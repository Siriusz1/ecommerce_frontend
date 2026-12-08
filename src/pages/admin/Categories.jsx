import { useState } from 'react'
import checkIcon from '../../assets/icons/admin/checkbox-check.svg'
import plusDark from '../../assets/icons/admin/plus-dark-sm.svg'
import plusWhite from '../../assets/icons/admin/plus-white-sm.svg'
import ActionMenu from '../../components/ActionMenu'
import AdminPagination from '../../components/admin/AdminPagination'
import { fieldClass } from '../../components/admin/fieldClass'
import NewGroupDialog from '../../components/admin/NewGroupDialog'
import PageTitle from '../../components/admin/PageTitle'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import {
  addCategory,
  addFilterGroup,
  addFilterOption,
  deleteCategory,
  deleteFilterGroup,
  deleteFilterOption,
  MAX_FEATURED,
  renameCategory,
  toggleCategoryFeatured,
  renameFilterGroup,
  useCategories,
  useFilterGroups,
  useProducts,
} from '../../services/adminStore'

const MESSAGES = { DUPLICATE: 'Já existe um item com esse nome.', EMPTY: 'Digite um nome.' }
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

// "Nova categoria / opção / grupo": campo + botão. O botão fica desabilitado enquanto não há nome; o erro do cadastro
// (nome repetido) aparece embaixo e some quando a pessoa volta a digitar.
function AddForm({ label, onAdd, placeholder = 'Ex: Mãos', className = '', autoFocus = false }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState()
  const [sending, setSending] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    // Enquanto a criação está em curso a lista ainda não recarregou (checkName em adminStore lê o
    // cache do cliente), então o segundo clique criaria o item de novo — e o aviso de nome repetido
    // apareceria para o item que a própria pessoa acabou de criar.
    if (sending) return
    setSending(true)
    const result = await onAdd(value)
    setSending(false)
    if (result.ok) {
      setValue('')
      setError(undefined)
    } else setError(MESSAGES[result.reason] ?? result.message)
  }

  return (
    <form onSubmit={submit} noValidate className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-center gap-3">
        <input
          // Só logo depois de criar um grupo: o cursor já vai para as opções dele.
          autoFocus={autoFocus}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          value={value}
          placeholder={placeholder}
          onChange={(event) => {
            setValue(event.target.value)
            setError(undefined)
          }}
          className={`${fieldClass} h-12 flex-1 font-normal ${error ? 'border-error' : ''}`}
        />
        {/* Sempre na cor de ação (Figma): com o campo vazio, o clique mostra "Digite um nome." */}
        {/* `disabled` só durante a criação em curso: sem ele, um segundo clique mandaria o mesmo nome de novo. */}
        <Button type="submit" icon={plusWhite} disabled={sending}>
          Adicionar
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </form>
  )
}

// Renomear no próprio lugar: o nome vira um campo, com "Salvar" e "Cancelar".
function RenameForm({ initial, label, onSave, onCancel }) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState()

  const submit = async (event) => {
    event.preventDefault()
    if (value.trim() === initial) return onCancel() // nada mudou
    const result = await onSave(value)
    if (result.ok) onCancel()
    else setError(MESSAGES[result.reason] ?? result.message)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-2">
      <div className="flex items-center gap-3">
        <input
          autoFocus
          aria-label={label}
          aria-invalid={error ? true : undefined}
          value={value}
          onKeyDown={(event) => event.key === 'Escape' && onCancel()}
          onChange={(event) => {
            setValue(event.target.value)
            setError(undefined)
          }}
          className={`${fieldClass} h-12 max-w-[420px] flex-1 ${error ? 'border-error' : ''}`}
        />
        <Button type="submit" size="small">
          Salvar
        </Button>
        <Button type="button" size="small" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </form>
  )
}

// Categorias e filtros por característica (/admin/categorias). As categorias são as do menu da loja e todo produto
// pertence a uma (por isso só se exclui uma categoria vazia). Os grupos de filtro (Área de aplicação, Tipo de pele...) são os
// da barra lateral da busca: cada grupo tem opções e um produto pode ter várias opções do mesmo grupo.
export default function Categories() {
  const categories = useCategories()
  const groups = useFilterGroups()
  const products = useProducts()

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [editingCategory, setEditingCategory] = useState(null)
  const [editingGroup, setEditingGroup] = useState(null)
  const [addingGroup, setAddingGroup] = useState(false)
  const [justCreated, setJustCreated] = useState(null) // grupo recém-criado: realce rápido e foco em "Nova opção"
  const [rowError, setRowError] = useState(null) // { id, message } da categoria que não pôde ser excluída
  const [confirmation, setConfirmation] = useState(null)
  const [error, setError] = useState()

  const pages = Math.max(1, Math.ceil(categories.length / pageSize))
  const current = Math.min(page, pages)
  const visible = categories.slice((current - 1) * pageSize, current * pageSize)

  const ask = ({ action, ...request }) =>
    setConfirmation({
      note: 'Essa ação não pode ser desfeita.',
      ...request,
      onConfirm: async () => {
        setConfirmation(null)
        const result = await action()
        setError(result.ok ? undefined : result.message)
      },
    })

  const removeCategory = (category) => {
    const count = products.filter((product) => product.category === category.id).length
    if (count > 0) {
      setRowError({ id: category.id, message: `Mova ou exclua ${plural(count, 'produto', 'produtos')} antes de excluir esta categoria.` })
      return
    }
    setRowError(null)
    ask({
      title: 'Excluir categoria?',
      description: `A categoria “${category.name}” será excluída.`,
      confirmLabel: 'Excluir',
      // Produtos excluídos que já foram vendidos continuam no banco e prendem a categoria.
      action: async () => {
        const result = await deleteCategory(category.id)
        return result.ok ? result : { ...result, message: `Não foi possível excluir “${category.name}”: ela ainda está ligada a produtos do histórico de vendas.` }
      },
    })
  }

  const optionCount = (groupId, optionId) => products.filter((product) => product.filters[groupId]?.includes(optionId)).length

  return (
    <div className="flex max-w-[1040px] flex-col gap-10">
      <PageTitle title="Categorias" description="Organize os produtos da loja. Todos precisam pertencer a uma categoria" />
      {error && (
        <p role="alert" className="-my-3 text-base font-semibold text-error">
          {error}
        </p>
      )}

      {/* -mt-4: 24px entre o título e a lista; os 40px são das demais seções. */}
      <div className="-mt-4 flex flex-col gap-5">
        <div className="rounded-xl border-2 border-card-border bg-card">
          {visible.map((category) => {
            const count = products.filter((product) => product.category === category.id).length
            const editing = editingCategory === category.id
            return (
              <div key={category.id} className="border-b border-card-border px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-1 items-center gap-3">
                    {/* Marcada = categoria principal: aparece no menu do topo da loja (no máximo 5). */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={Boolean(category.featured)}
                      aria-label={`Mostrar ${category.name} no menu da loja`}
                      onClick={async () => {
                        const result = await toggleCategoryFeatured(category.id)
                        const message = result.reason === 'LIMIT' ? `Você já tem ${MAX_FEATURED} categorias no menu. Desmarque uma antes.` : result.message
                        setRowError(result.ok ? null : { id: category.id, message })
                      }}
                      className={`flex size-6 shrink-0 items-center justify-center rounded-[4px] border-2 border-red-800 focus-visible:shadow-ring focus-visible:outline-none ${
                        category.featured ? 'bg-red-800' : ''
                      }`}
                    >
                      {category.featured && <img src={checkIcon} alt="" className="size-5" />}
                    </button>
                    {editing ? (
                      <RenameForm
                        initial={category.name}
                        label={`Novo nome da categoria ${category.name}`}
                        onSave={(name) => renameCategory(category.id, name)}
                        onCancel={() => setEditingCategory(null)}
                      />
                    ) : (
                      <div className="flex w-[320px] flex-col gap-1 whitespace-nowrap">
                        <p className="text-xl font-medium text-red-300">{category.name}</p>
                        <p className="text-sm font-medium text-neutral-300">{plural(count, 'produto', 'produtos')}</p>
                      </div>
                    )}
                  </div>
                  {!editing && (
                    <ActionMenu
                      label={`Ações da categoria ${category.name}`}
                      items={[
                        { label: 'Renomear', onSelect: () => setEditingCategory(category.id) },
                        { label: 'Excluir', onSelect: () => removeCategory(category), danger: true },
                      ]}
                    />
                  )}
                </div>
                {rowError?.id === category.id && (
                  <p role="alert" className="mt-2 text-sm font-semibold text-error">
                    {rowError.message}
                  </p>
                )}
              </div>
            )
          })}

          <div className="flex flex-col gap-4 px-5 py-4">
            <p className="text-sm text-muted">
              Você pode selecionar até {MAX_FEATURED} categorias principais, que ficam disponíveis no menu superior da loja.
            </p>
            <p className="text-lg font-semibold text-red-300">Nova Categoria</p>
            <AddForm label="Nome da nova categoria" onAdd={addCategory} />
          </div>
        </div>

        <AdminPagination
          page={current}
          pageSize={pageSize}
          total={categories.length}
          noun="categorias"
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>

      <section aria-labelledby="filters-title" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="filters-title" className="font-heading text-[2rem] font-semibold text-red-300">
            Filtros por característica
          </h2>
          <p className="text-base text-neutral-300">
            Grupos de opções para o cliente refinar a busca. Um produto pode ter <strong>várias</strong> opções do mesmo grupo,
            como um creme para rosto e corpo.
          </p>
        </div>

        {/* "Novo grupo" abre o modal de criação (NewGroupDialog, no fim da tela). O grupo criado entra no fim da lista, com um
            realce rápido e o cursor já em "Nova opção" dele. */}
        <Button
          type="button"
          variant="outline"
          size="small"
          icon={plusDark}
          hoverIcon={plusWhite}
          aria-haspopup="dialog"
          onClick={() => setAddingGroup(true)}
          className="self-start"
        >
          Novo grupo
        </Button>

        <div className="rounded-xl border border-card-border bg-panel">
          {groups.length === 0 && <p className="p-5 text-base text-muted">Nenhum grupo de filtro cadastrado.</p>}
          {groups.map((group) => (
            <div
              key={group.id}
              className={`flex flex-col gap-4 border-b-2 border-card-border bg-card p-5 first:rounded-t-xl last:rounded-b-xl last:border-b-0 ${
                justCreated === group.id ? 'animate-group-created motion-reduce:animate-none' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                {editingGroup === group.id ? (
                  <RenameForm
                    initial={group.name}
                    label={`Novo nome do grupo ${group.name}`}
                    onSave={(name) => renameFilterGroup(group.id, name)}
                    onCancel={() => setEditingGroup(null)}
                  />
                ) : (
                  <div className="flex flex-col gap-1 whitespace-nowrap">
                    <p className="text-lg font-semibold text-red-300">{group.name}</p>
                    <p className="text-[13px] font-medium text-neutral-300">{plural(group.options.length, 'opção', 'opções')} · várias por produto</p>
                  </div>
                )}
                {editingGroup !== group.id && (
                  <ActionMenu
                    label={`Ações do grupo ${group.name}`}
                    items={[
                      { label: 'Renomear', onSelect: () => setEditingGroup(group.id) },
                      {
                        label: 'Excluir',
                        danger: true,
                        onSelect: () =>
                          ask({
                            title: 'Excluir grupo de filtros?',
                            description: `O grupo “${group.name}” e ${group.options.length === 1 ? 'a opção dele' : `as ${group.options.length} opções dele`} serão excluídos, e os produtos perdem esses filtros.`,
                            confirmLabel: 'Excluir grupo',
                            action: () => deleteFilterGroup(group.id),
                          }),
                      },
                    ]}
                  />
                )}
              </div>

              <ul className="flex flex-wrap items-center gap-2">
                {group.options.map((option) => {
                  const count = optionCount(group.id, option.id)
                  const remove = () =>
                    ask({
                      title: 'Remover opção?',
                      description: `A opção “${option.label}” sai de ${plural(count, 'produto', 'produtos')} e do filtro “${group.name}” da loja.`,
                      confirmLabel: 'Remover',
                      action: () => deleteFilterOption(group.id, option.id),
                    })
                  return (
                    <li key={option.id} className="flex items-center gap-1.5 rounded-[20px] border border-card-border bg-card px-2.5 py-[5px] text-[13px] font-semibold text-red-300">
                      {option.label}
                      <span aria-label={plural(count, 'produto', 'produtos')} className="rounded-[20px] bg-red-300 px-1.5 py-px text-[11px] font-bold text-neutral-700">
                        {count}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remover a opção ${option.label}`}
                        onClick={remove}
                        className="rounded-card font-normal text-neutral-300"
                      >
                        ×
                      </button>
                    </li>
                  )
                })}
              </ul>

              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-medium text-neutral-300">Nova opção em {group.name}</p>
                <AddForm
                  label={`Nova opção em ${group.name}`}
                  autoFocus={justCreated === group.id}
                  onAdd={(label) => addFilterOption(group.id, label)}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {addingGroup && (
        <NewGroupDialog
          onCancel={() => setAddingGroup(false)}
          onCreate={async (name) => {
            const result = await addFilterGroup(name)
            if (result.ok) {
              setAddingGroup(false)
              setJustCreated(result.id)
            }
            return result
          }}
        />
      )}
      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </div>
  )
}
