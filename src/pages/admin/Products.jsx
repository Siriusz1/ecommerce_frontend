import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import editIcon from '../../assets/icons/admin/edit.svg'
import plusWhite from '../../assets/icons/admin/plus-white-sm.svg'
import trashIcon from '../../assets/icons/admin/trash.svg'
import IconAction from '../../components/admin/IconAction'
import PageTitle from '../../components/admin/PageTitle'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import { deleteProduct, useAdminCategories, useAdminProducts } from '../../services/adminStore'
import { formatMoney } from '../../utils/format'

// Produtos (/admin/produtos): lista simples com nome, descrição, categoria, preço e estoque,
// com editar e excluir — o cadastro (consulta, inserção, alteração e remoção) do checklist.
export default function Products() {
  const navigate = useNavigate()
  const products = useAdminProducts()
  const categories = useAdminCategories()
  const [confirmation, setConfirmation] = useState(null)

  const categoryName = (id) => categories.find((c) => c.id === id)?.name ?? '—'

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Produtos"
        action={
          <Button as={Link} to="/admin/produtos/novo" icon={plusWhite}>
            Novo produto
          </Button>
        }
      />

      <div className="rounded-card border-2 border-card-border bg-card p-3">
        {products.length === 0 && <p className="px-3 py-8 text-base text-muted">Nenhum produto cadastrado.</p>}

        {products.map((product) => (
          <div key={product.id} className="flex items-center gap-4 border-b border-card-border px-3 py-3 last:border-b-0">
            <div className="flex w-[300px] shrink-0 flex-col gap-0.5">
              <p className="text-xs font-medium text-ink-soft">{categoryName(product.category)}</p>
              <p className="truncate text-base font-medium text-red-800">{product.name}</p>
            </div>
            <p className="min-w-0 flex-1 truncate text-base text-red-300">{product.description}</p>
            <p className="w-28 shrink-0 text-right font-heading text-lg font-semibold text-red-800">{formatMoney(product.price)}</p>
            <p className="w-24 shrink-0 text-right text-sm font-medium text-ink-soft">{product.stock} em estoque</p>
            <div className="flex shrink-0 gap-3">
              <IconAction icon={editIcon} label={`Editar ${product.name}`} onClick={() => navigate(`/admin/produtos/${product.id}/editar`)} />
              <IconAction
                icon={trashIcon}
                label={`Excluir ${product.name}`}
                onClick={() =>
                  setConfirmation({
                    title: 'Excluir produto?',
                    description: `“${product.name}” será excluído. Essa ação não pode ser desfeita.`,
                    confirmLabel: 'Excluir',
                    onConfirm: async () => {
                      setConfirmation(null)
                      await deleteProduct(product.id)
                    },
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </div>
  )
}
