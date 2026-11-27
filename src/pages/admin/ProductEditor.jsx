import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Breadcrumb from '../../components/Breadcrumb'
import Button from '../../components/Button'
import { addProduct, updateProduct, useAdminCategories, useAdminProducts } from '../../services/adminStore'

// Produto (/admin/produtos/novo e /admin/produtos/:productId/editar): formulário simples com nome,
// descrição, categoria, preço e estoque — o cadastro de produto do checklist.
export default function ProductEditor() {
  const { productId } = useParams()
  const products = useAdminProducts()
  const categories = useAdminCategories()
  const product = productId ? products.find((p) => p.id === productId) : undefined

  // Editando: enquanto os produtos não chegam do backend, só mostra um "carregando" (o form
  // monta logo depois, já preenchido). O `key` recria o form ao trocar de produto.
  if (productId && !product) {
    return <p className="text-lg text-red-300">Carregando…</p>
  }

  return <ProductForm key={product?.id ?? 'novo'} product={product} categories={categories} />
}

const inputClass = 'h-12 rounded-card border-2 border-card-border bg-card px-3 text-base text-red-800'

function ProductForm({ product, categories }) {
  const navigate = useNavigate()
  const productId = product?.id

  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [categoryId, setCategoryId] = useState(product?.category ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [stock, setStock] = useState(product ? String(product.stock) : '0')

  const valid = Boolean(name.trim() && description.trim() && categoryId && Number(price) > 0)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!valid) return
    const data = {
      name: name.trim(),
      description: description.trim(),
      category: categoryId,
      price: Number(price),
      stock: Number(stock),
    }
    if (productId) await updateProduct(productId, data)
    else await addProduct(data)
    navigate('/admin/produtos')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-[640px] flex-col gap-6">
      <Breadcrumb items={[{ label: 'Produtos', to: '/admin/produtos' }, { label: productId ? 'Editar produto' : 'Novo produto' }]} />
      <h1 className="font-heading text-heading font-semibold text-red-300">{productId ? 'Editar produto' : 'Novo produto'}</h1>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-red-300">
          Nome do produto *
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoFocus />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-red-300">
          Descrição *
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[100px] rounded-card border-2 border-card-border bg-card p-3 text-base text-red-800"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-red-300">
          Categoria *
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
            <option value="">Selecione</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-red-300">
            Preço (R$) *
            <input type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-red-300">
            Estoque
            <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} className={inputClass} />
          </label>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button as={Link} to="/admin/produtos" variant="outline">
          Cancelar
        </Button>
        <Button type="submit" disabled={!valid}>
          {productId ? 'Salvar alterações' : 'Cadastrar produto'}
        </Button>
      </div>
    </form>
  )
}
