import { useState } from 'react'
import editIcon from '../../assets/icons/admin/edit.svg'
import checkIcon from '../../assets/icons/admin/checkbox-check.svg'
import plusWhite from '../../assets/icons/admin/plus-white-sm.svg'
import trashIcon from '../../assets/icons/admin/trash.svg'
import IconAction from '../../components/admin/IconAction'
import PageTitle from '../../components/admin/PageTitle'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import {
  addCategory,
  deleteCategory,
  MAX_FEATURED,
  renameCategory,
  toggleCategoryFeatured,
  useAdminCategories,
  useAdminProducts,
} from '../../services/adminStore'

const inputClass = 'h-12 rounded-card border-2 border-card-border bg-card px-3 text-base text-red-800'

// Categorias (/admin/categorias): cadastro (consulta, inserção, alteração e remoção) de categorias,
// com a marcação de "principal" (aparece no menu da loja).
export default function Categories() {
  const categories = useAdminCategories()
  const products = useAdminProducts()
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [rowError, setRowError] = useState(null)
  const [confirmation, setConfirmation] = useState(null)

  const add = async (event) => {
    event.preventDefault()
    const result = await addCategory(newName)
    if (result.ok) {
      setNewName('')
      setError('')
    } else {
      setError(result.reason === 'DUPLICATE' ? 'Já existe uma categoria com esse nome.' : 'Digite um nome.')
    }
  }

  const rename = async (event) => {
    event.preventDefault()
    const result = await renameCategory(editing, editValue)
    if (result.ok) setEditing(null)
    else setError('Já existe uma categoria com esse nome.')
  }

  const remove = (category) => {
    const count = products.filter((p) => p.category === category.id).length
    if (count > 0) {
      setRowError({ id: category.id, message: `Mova ou exclua ${count} produto(s) antes de excluir esta categoria.` })
      return
    }
    setRowError(null)
    setConfirmation({
      title: 'Excluir categoria?',
      description: `A categoria “${category.name}” será excluída. Essa ação não pode ser desfeita.`,
      confirmLabel: 'Excluir',
      onConfirm: async () => {
        setConfirmation(null)
        await deleteCategory(category.id)
      },
    })
  }

  const toggle = async (category) => {
    const result = await toggleCategoryFeatured(category.id)
    setRowError(result.ok ? null : { id: category.id, message: `Você já tem ${MAX_FEATURED} categorias no menu. Desmarque uma antes.` })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Categorias" description="Organize os produtos da loja. Todos precisam pertencer a uma categoria." />

      <div className="max-w-[640px] overflow-hidden rounded-card border-2 border-card-border bg-card">
        {categories.map((category) => (
          <div key={category.id} className="border-b border-card-border px-5 py-4 last:border-b-0">
            {rowError?.id === category.id && (
              <p role="alert" className="mb-2 text-sm font-semibold text-error">
                {rowError.message}
              </p>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={Boolean(category.featured)}
                aria-label={`Mostrar ${category.name} no menu da loja`}
                onClick={() => toggle(category)}
                className={`flex size-6 shrink-0 items-center justify-center rounded-[4px] border-2 border-red-800 ${category.featured ? 'bg-red-800' : ''}`}
              >
                {category.featured && <img src={checkIcon} alt="" className="size-5" />}
              </button>

              {editing === category.id ? (
                <form onSubmit={rename} className="flex flex-1 items-center gap-3">
                  <input autoFocus value={editValue} onChange={(e) => setEditValue(e.target.value)} className={`${inputClass} flex-1`} />
                  <Button type="submit" size="small">
                    Salvar
                  </Button>
                  <Button type="button" size="small" variant="outline" onClick={() => setEditing(null)}>
                    Cancelar
                  </Button>
                </form>
              ) : (
                <>
                  <p className="flex-1 text-xl font-medium text-red-300">{category.name}</p>
                  <div className="flex gap-3">
                    <IconAction
                      icon={editIcon}
                      label={`Renomear a categoria ${category.name}`}
                      onClick={() => {
                        setEditing(category.id)
                        setEditValue(category.name)
                      }}
                    />
                    <IconAction icon={trashIcon} label={`Excluir a categoria ${category.name}`} onClick={() => remove(category)} />
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        <form onSubmit={add} className="flex flex-col gap-2 px-5 py-4">
          <p className="text-lg font-semibold text-red-300">Nova categoria</p>
          <div className="flex items-center gap-3">
            <input
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                setError('')
              }}
              placeholder="Nome da categoria"
              className={`${inputClass} flex-1`}
            />
            <Button type="submit" icon={plusWhite}>
              Adicionar
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-semibold text-error">
              {error}
            </p>
          )}
        </form>
      </div>

      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </div>
  )
}
