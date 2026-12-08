import { RATINGS, activeFilterCount, selectedOptions, visibleGroups } from '../../utils/search'
import Stars from '../Stars'
import FilterCheckbox from './FilterCheckbox'
import FilterSection from './FilterSection'

const toggle = (list, item) => (list.includes(item) ? list.filter((current) => current !== item) : [...list, item])

// Coluna de filtros da busca. Não guarda estado: tudo vem de `filters` (lido do endereço) e cada mudança sai por `onChange`
// como um trecho de parâmetros, ex.: onChange({ tipo: ['Limpeza'] }). As categorias e os grupos (Área de aplicação, Tipo de
// pele...) são os cadastrados no painel, em Categorias.
export default function FiltersPanel({ filters, categories, groups, onChange }) {
  const { types, ratings } = filters
  const chosen = selectedOptions(filters)

  return (
    <aside aria-label="Filtros" className="flex w-[302px] flex-col gap-8">
      {activeFilterCount(filters) > 0 && (
        // Limpa só os filtros: a palavra buscada e a ordem escolhida continuam. Só aparece com algo marcado.
        <button
          type="button"
          onClick={() => onChange({ tipo: null, filtro: null, estrelas: null })}
          className="-mb-4 self-start rounded-card py-1 text-base font-medium text-link underline decoration-from-font focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
        >
          Limpar filtros
        </button>
      )}

      <FilterSection title="Categoria">
        <div className="flex flex-col gap-3">
          {categories.map(({ id, name }) => (
            <FilterCheckbox key={id} checked={types.includes(name)} onChange={() => onChange({ tipo: toggle(types, name) })}>
              {name}
            </FilterCheckbox>
          ))}
        </div>
      </FilterSection>

      {visibleGroups(groups, chosen).map((group) => (
        <FilterSection key={group.id} title={group.name}>
          <div className="flex flex-col gap-3">
            {group.options.map((option) => (
              <FilterCheckbox key={option.id} checked={chosen.includes(option.id)} onChange={() => onChange({ filtro: toggle(chosen, option.id) })}>
                {option.label}
              </FilterCheckbox>
            ))}
          </div>
        </FilterSection>
      ))}

      <FilterSection title="Avaliação">
        <div className="flex flex-col gap-3">
          {RATINGS.map((stars) => (
            <FilterCheckbox key={stars} checked={ratings.includes(stars)} onChange={() => onChange({ estrelas: toggle(ratings, stars) })}>
              <Stars rating={stars} total={5} tone="card" />
            </FilterCheckbox>
          ))}
        </div>
      </FilterSection>
    </aside>
  )
}
