import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import saveDisabledIcon from '../../assets/icons/admin/save-disabled.svg'
import saveIcon from '../../assets/icons/admin/save.svg'
import { Field, Select } from '../../components/admin/AdminField'
import FilterPicker from '../../components/admin/FilterPicker'
import { EditableInput, FormActions, LABEL, PhotoManager, Section, VariantFields } from '../../components/admin/productForm'
import { readPrices, useVariantForm } from '../../components/admin/useVariantForm'
import Breadcrumb from '../../components/Breadcrumb'
import Button from '../../components/Button'
import ProductCard from '../../components/ProductCard'
import { addProduct, updateProduct, useCatalogStatus, useCategories, useFilterGroups, useProducts } from '../../services/adminStore'
import { formatPrice } from '../../utils/format'

// Produto (/admin/produtos/novo e /admin/produtos/:produto/editar): informações, estoque e preços, e fotos.
//   - Novo: cadastra o produto com o primeiro volume; outros entram depois, por "Adicionar volume" na lista.
//   - Editar: o campo "Volume" escolhe qual volume está sendo editado (?volume=<id> abre direto num deles). Dá para mexer em
//     vários antes de salvar; tudo é gravado junto.
export default function ProductEditor() {
  const { productId } = useParams()
  const status = useCatalogStatus()
  const product = useProducts().find((item) => item.id === productId)

  // O formulário parte dos dados salvos: espera o catálogo chegar antes de montar.
  if (status === 'loading') return <p className="text-lg text-muted">Carregando…</p>
  if (productId && !product) {
    return (
      <div className="flex flex-col items-start gap-4 text-red-300">
        <h1 className="font-heading text-heading font-semibold">Produto não encontrado</h1>
        <Link to="/admin/produtos" className="text-xl font-semibold underline">
          Voltar para os produtos
        </Link>
      </div>
    )
  }
  // `key`: trocar de produto recria o formulário do zero (nada do que foi digitado vaza de um para o outro).
  return <ProductForm key={productId ?? 'novo'} product={product} />
}

const draftOf = (variant) => ({
  priceText: formatPrice(variant.price),
  promoText: variant.promoPrice ? formatPrice(variant.promoPrice) : '',
  stock: variant.stock,
})

// Edição dos volumes que já existem: um rascunho por volume, e o mesmo formato de `form` que o VariantFields usa no cadastro.
function useVariantDrafts(variants, initialId) {
  // Fotografia de quando a tela abriu: só o que a pessoa mudou aqui é gravado.
  const [original] = useState(() => Object.fromEntries(variants.map((variant) => [variant.id, variant])))
  const [drafts, setDrafts] = useState(() => Object.fromEntries(variants.map((variant) => [variant.id, draftOf(variant)])))
  const [selectedId, setSelectedId] = useState(() => (original[initialId] ? initialId : variants[0]?.id))
  if (variants.length === 0) return null

  const read = (id) => {
    const draft = drafts[id]
    const prices = readPrices(draft.priceText, draft.promoText)
    return { ...prices, stock: draft.stock, valid: prices.price > 0 && !prices.promoError }
  }
  const changed = Object.values(original).flatMap((variant) => {
    const { price, promo, stock } = read(variant.id)
    const changes = {}
    if (price !== variant.price || promo !== variant.promoPrice) Object.assign(changes, { price, promoPrice: promo })
    if (stock !== variant.stock) changes.stock = stock
    return Object.keys(changes).length > 0 ? [{ id: variant.id, ...changes }] : []
  })
  const set = (field) => (value) => setDrafts((current) => ({ ...current, [selectedId]: { ...current[selectedId], [field]: value } }))
  const invalid = Object.values(original).find((variant) => !read(variant.id).valid)

  return {
    ...drafts[selectedId],
    ...read(selectedId),
    volume: original[selectedId].volume,
    setVolume: (volume) => setSelectedId(variants.find((variant) => variant.volume === volume).id),
    sku: original[selectedId].sku ?? '',
    setPriceText: set('priceText'),
    setPromoText: set('promoText'),
    setStock: set('stock'),
    valid: !invalid,
    invalidVolume: invalid?.volume,
    changed,
  }
}

// Abas da tela de produto. Não estão no Figma deste formulário, mas o conteúdo delas mora no banco e precisa de onde editar.
const PAGE_TEXTS = [
  { field: 'howToUse', label: 'Como utilizar', placeholder: 'Um passo por linha.' },
  { field: 'ingredients', label: 'Ingredientes', placeholder: 'Ex.: Água, aloe vera, glicerina vegetal.' },
  { field: 'sustainability', label: 'Sustentabilidade', placeholder: 'Origem dos ingredientes, embalagem, descarte...' },
]

const sameList = (a, b) => a.length === b.length && a.every((item, index) => item === b[index])
const optionIds = (filters) => Object.values(filters).flat().toSorted()

function ProductForm({ product }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const categories = useCategories()
  const filterGroups = useFilterGroups()
  const editing = Boolean(product)

  const [initial] = useState(product)
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [categoryId, setCategoryId] = useState(product?.category ?? '')
  const [filters, setFilters] = useState(product?.filters ?? {})
  const [photos, setPhotos] = useState(product?.photos ?? [])
  const [texts, setTexts] = useState(() => Object.fromEntries(PAGE_TEXTS.map(({ field }) => [field, product?.[field] ?? ''])))
  const newVariant = useVariantForm({ productName: name })
  const drafts = useVariantDrafts(product?.variants ?? [], Number(params.get('volume')))
  const variant = drafts ?? newVariant
  const [sending, setSending] = useState(false)
  const [error, setError] = useState()

  const valid = Boolean(name.trim() && description.trim() && categoryId && optionIds(filters).length > 0 && photos.length > 0 && variant.valid)
  const dirty =
    !editing ||
    name.trim() !== initial.name ||
    description.trim() !== initial.description ||
    categoryId !== initial.category ||
    !sameList(optionIds(filters), optionIds(initial.filters)) ||
    !sameList(photos, initial.photos) ||
    PAGE_TEXTS.some(({ field }) => texts[field].trim() !== initial[field]) ||
    drafts.changed.length > 0
  const canSave = valid && dirty && !sending

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSave) return
    setSending(true)
    const data = { name: name.trim(), description: description.trim(), category: categoryId, filters, photos, ...texts }
    const result = editing ? await updateProduct(product.id, data, drafts.changed) : await addProduct({ ...data, variant: newVariant.data })
    setSending(false)
    if (result.ok) navigate('/admin/produtos')
    else setError(result.message)
  }

  const title = editing ? 'Editar produto' : 'Novo produto'
  const previewProduct = {
    name: name.trim() || 'Nome do produto',
    description: description.trim() || 'A descrição aparece aqui.',
    price: (variant.promoError ? null : variant.promo) ?? variant.price ?? 0,
    rating: product?.rating ?? 0,
    reviews: product?.reviews ?? 0,
    image: photos[0]?.url,
  }

  let note = editing ? 'As alterações serão publicadas após salvar.' : 'Com estoque maior que zero, o produto aparece na página inicial após cadastrar.'
  if (editing && !dirty) note = 'Altere alguma informação para salvar.'
  else if (drafts?.invalidVolume && drafts.invalidVolume !== drafts.volume) note = `Corrija os preços do volume ${drafts.invalidVolume} para salvar.`
  else if (!valid) note = 'Preencha os campos com * e mantenha ao menos uma foto.'

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
      <div className="flex flex-col gap-[18px]">
        <Breadcrumb className="-mb-[5px]" items={[{ label: 'Produtos', to: '/admin/produtos' }, { label: title }]} />
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-heading font-semibold text-red-300">{title}</h1>
          {editing && <span className="rounded-card bg-field-readonly px-3.5 py-2 text-sm font-semibold text-red-300">ID {product.id}</span>}
        </div>
        <p className="text-lg leading-[23px] text-red-300">
          {editing ? 'Atualize os detalhes, o preço e a disponibilidade do seu produto.' : 'Preencha os dados, defina preço e estoque e adicione ao menos uma foto.'}
        </p>
      </div>

      <div className="grid grid-cols-[681px_minmax(0,1fr)] items-start gap-6">
        <div className="flex flex-col gap-6">
          <Section title="Informações do produto" strong>
            <Field label="Nome do produto*" labelClassName={LABEL}>
              {(fieldProps) => (
                <EditableInput
                  {...fieldProps}
                  maxLength={150}
                  value={name}
                  placeholder="Ex.: Botanica Renewal – Sabonete Líquido"
                  onChange={(event) => setName(event.target.value)}
                  className="h-14 text-xl"
                />
              )}
            </Field>
            <Field label="Descrição*" labelClassName={LABEL}>
              {(fieldProps) => (
                <EditableInput
                  {...fieldProps}
                  multiline
                  value={description}
                  placeholder="Descreva o produto, seus benefícios e modo de uso."
                  onChange={(event) => setDescription(event.target.value)}
                  className="min-h-[121px] resize-y p-3.5 text-xl leading-[1.55]"
                />
              )}
            </Field>
            <div className="flex items-start gap-5">
              <Field label="Filtro por característica *" labelClassName={LABEL} className="w-[347px]">
                {(fieldProps) => <FilterPicker {...fieldProps} value={filters} groups={filterGroups} onChange={setFilters} />}
              </Field>
              <Field label="Categoria *" labelClassName={LABEL} className="w-[265px]">
                {(fieldProps) => (
                  <Select
                    {...fieldProps}
                    height="h-14"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    options={[{ value: '', label: 'Selecione a categoria' }, ...categories.map((item) => ({ value: item.id, label: item.name }))]}
                  />
                )}
              </Field>
            </div>
          </Section>

          <Section title="Estoque e preços">
            <VariantFields form={variant} existing={product?.volumes} />
          </Section>

          <Section title="Fotos" heading="serif" aside={<p className="text-sm font-medium text-muted">É necessário pelo menos uma foto.</p>}>
            <PhotoManager photos={photos} onChange={setPhotos} />
          </Section>

          <Section title="Página do produto" aside={<p className="text-sm font-medium text-muted">Opcional. Aparece nas abas do produto.</p>}>
            {PAGE_TEXTS.map(({ field, label, placeholder }) => (
              <Field key={field} label={label} labelClassName={LABEL}>
                {(fieldProps) => (
                  <EditableInput
                    {...fieldProps}
                    multiline
                    value={texts[field]}
                    placeholder={placeholder}
                    onChange={(event) => setTexts((current) => ({ ...current, [field]: event.target.value }))}
                    className="min-h-[92px] resize-y p-3.5 text-base leading-normal"
                  />
                )}
              </Field>
            ))}
          </Section>
        </div>

        {/* Como o cartão vai aparecer na loja; acompanha a rolagem. */}
        <aside aria-label="Pré-visualização na loja" className="sticky top-[116px]">
          <ProductCard preview product={previewProduct} />
        </aside>
      </div>

      <FormActions note={error ?? note} failed={Boolean(error)}>
        <Link to="/admin/produtos" className="flex h-12 items-center rounded-card px-5 text-base font-semibold text-red-300 hover:underline">
          Cancelar
        </Link>
        <Button type="submit" disabled={!canSave} icon={saveIcon} disabledIcon={saveDisabledIcon} className="gap-2! px-5!">
          {sending ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar produto'}
        </Button>
      </FormActions>
    </form>
  )
}
