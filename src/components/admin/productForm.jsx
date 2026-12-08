import { useRef, useState } from 'react'
import fieldEdit from '../../assets/icons/admin/field-edit.svg'
import photoAdd from '../../assets/icons/admin/photo-add.svg'
import photoRemove from '../../assets/icons/admin/photo-remove.svg'
import { isBottle } from '../../data/products'
import { configList, useConfig } from '../../services/adminStore'
import { formatPrice } from '../../utils/format'
import { parseMoney } from '../../utils/admin'
import { Field, Select } from './AdminField'
import { fieldClass } from './fieldClass'
import StockStepper from './StockStepper'

// Peças das telas de produto do painel: ProductEditor (novo e editar) e VariantEditor (novo volume). Nome, descrição,
// categoria, filtros e fotos são do produto, iguais em todos os volumes; código, estoque e preços são de cada volume.

const MAX_PHOTOS = 6
const MAX_PHOTO_BYTES = 5 * 1024 * 1024 // o mesmo limite do backend
export const LABEL = 'text-xl' // rótulos dos campos: Mulish 20px (o peso semibold vem do Field)

// Bloco do formulário. Títulos em Mulish 24px; o de fotos (e os blocos de apoio), Fraunces 23px (Figma).
export function Section({ title, aside, heading = 'sans', strong = false, children }) {
  return (
    <section className={`flex flex-col gap-5 rounded-card border-card-border bg-card p-6 ${strong ? 'border-2' : 'border'}`}>
      <div className="flex items-center justify-between gap-4">
        <h2 className={heading === 'serif' ? 'font-heading text-[23px] font-semibold text-red-300' : 'text-2xl font-semibold text-red-300'}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

// Campo de texto com o lápis à direita (Figma): só um indicativo de que dá para editar.
export function EditableInput({ multiline = false, className = '', ...props }) {
  const Element = multiline ? 'textarea' : 'input'
  return (
    <div className="relative">
      <Element {...props} className={`${fieldClass} pr-11 ${className}`} />
      {!props.disabled && (
        <img src={fieldEdit} alt="" className={`pointer-events-none absolute right-3 size-6 ${multiline ? 'top-3.5' : 'top-1/2 -translate-y-1/2'}`} />
      )}
    </div>
  )
}

// Fotos do produto (valem para todos os volumes): 220x220, a primeira é a "Principal" (a do cartão da loja). Cada foto pode
// virar a principal ou sair; os espaços tracejados abrem o seletor de arquivos. Cada foto é { url, path } (já salva) ou
// { url, file } (nova: sobe ao salvar o produto).
export function PhotoManager({ photos, onChange }) {
  const fileRef = useRef(null)
  const [rejected, setRejected] = useState(false)

  const addPhotos = (event) => {
    const chosen = [...event.target.files]
    const files = chosen.filter((file) => /^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= MAX_PHOTO_BYTES)
    setRejected(files.length < chosen.length)
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    onChange([...photos, ...files.slice(0, MAX_PHOTOS - photos.length).map((file) => ({ url: URL.createObjectURL(file), file }))])
  }
  const makePrincipal = (index) => onChange([photos[index], ...photos.filter((_, i) => i !== index)])

  return (
    <>
      <ul className="-mb-1 flex gap-4 overflow-x-auto pb-3 [scrollbar-color:var(--color-neutral-400)_transparent]">
        {photos.map((photo, index) => (
          <li key={photo.path ?? photo.url} className="group relative size-[220px] shrink-0 overflow-hidden rounded-card">
            <img src={photo.url} alt={`Foto ${index + 1} do produto`} className={`size-full ${isBottle(photo.url) ? 'bg-neutral-500 object-contain py-6' : 'object-cover'}`} />
            <div className="absolute inset-x-3 top-3 flex items-start justify-between">
              {index === 0 ? <span className="rounded-full bg-red-300 px-2.5 py-1 text-xs font-bold text-neutral-700">Principal</span> : <span />}
              <button
                type="button"
                aria-label={`Remover a foto ${index + 1}`}
                onClick={() => onChange(photos.filter((_, i) => i !== index))}
                className="rounded-full bg-neutral-700"
              >
                <img src={photoRemove} alt="" className="size-5" />
              </button>
            </div>
            {/* Aparece ao passar o mouse (ou ao chegar pelo teclado) nas fotos que não são a principal. */}
            {index > 0 && (
              <button
                type="button"
                onClick={() => makePrincipal(index)}
                className="absolute inset-x-3 bottom-3 rounded-card bg-neutral-700/95 py-2 text-sm font-semibold text-red-300 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none"
              >
                Tornar principal
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: MAX_PHOTOS - photos.length }, (_, slot) => (
          <li key={`slot-${slot}`} className="shrink-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex size-[220px] flex-col items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-photo-border bg-panel text-[13px] font-medium text-placeholder"
            >
              <img src={photoAdd} alt="" className="size-6" />
              <span className="text-center">
                Foto
                <br />
                {photos.length + slot + 1}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {rejected && (
        <p role="alert" className="text-sm font-semibold text-error">
          Use imagens JPG, PNG ou WebP de até 5 MB.
        </p>
      )}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addPhotos} aria-label="Adicionar fotos" />
    </>
  )
}

const moneyField = (value, setValue, placeholder = 'R$ 0,00') => ({
  inputMode: 'decimal',
  value,
  placeholder,
  onChange: (event) => setValue(event.target.value),
  onFocus: (event) => event.target.select(),
  // Ao sair do campo o valor vira "R$ 89,90"; o que não é número fica como está (o erro aparece embaixo).
  onBlur: () => {
    const parsed = parseMoney(value)
    if (parsed !== null) setValue(formatPrice(parsed))
  },
})

// Campos do volume (bloco "Estoque e preços" do Figma): código, volume, estoque, preço de venda e promocional.
// `existing`: volumes já cadastrados. Na edição, o campo "Volume" escolhe qual deles está sendo editado.
export function VariantFields({ form, existing }) {
  const { volumes } = useConfig() // os volumes oferecidos no cadastro vêm do banco
  const volumeOptions = (existing ?? configList(volumes)).map((item) => ({ value: item, label: item }))
  return (
    <>
      <div className="flex items-start gap-5">
        <Field label="Código do produto" labelClassName={LABEL} className="w-[183px] shrink-0">
          {(fieldProps) => (
            <input
              {...fieldProps}
              readOnly
              value={form.sku}
              placeholder="Gerado ao salvar"
              title="Gerado a partir do nome do produto e do volume"
              className={`${fieldClass} h-14 bg-field-readonly! font-semibold text-red-800/60!`}
            />
          )}
        </Field>
        <Field label="Volume *" labelClassName={LABEL} error={form.volumeError} className="w-[216px] shrink-0">
          {(fieldProps) => (
            <Select
              {...fieldProps}
              height="h-14"
              value={form.volume}
              onChange={(event) => form.setVolume(event.target.value)}
              options={existing ? volumeOptions : [{ value: '', label: 'Selecione o volume' }, ...volumeOptions]}
            />
          )}
        </Field>
        <Field label="Estoque disponível *" labelClassName={LABEL} className="w-[194px] shrink-0">
          {(fieldProps) => <StockStepper id={fieldProps.id} variant="field" label="estoque disponível" value={form.stock} onChange={form.setStock} />}
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-5">
          <Field label="Preço de venda *" labelClassName={LABEL} className="flex-1">
            {(fieldProps) => <EditableInput {...fieldProps} {...moneyField(form.priceText, form.setPriceText)} className="h-14 text-xl" />}
          </Field>
          <Field label="Preço promocional" labelClassName={LABEL} error={form.promoError} className="flex-1">
            {(fieldProps) => <EditableInput {...fieldProps} {...moneyField(form.promoText, form.setPromoText, 'R$ 0,00 (opcional)')} className="h-14 text-xl" />}
          </Field>
        </div>
        <p className="text-sm leading-normal text-muted">
          O preço promocional vale na loja assim que você salvar. Para voltar ao preço de venda, apague o campo.
        </p>
      </div>
    </>
  )
}

// Rodapé das telas de produto: aviso à esquerda, Cancelar e a ação principal à direita.
export function FormActions({ note, failed = false, children }) {
  return (
    <div className="flex items-center justify-between border-t border-card-border pt-6">
      <p role={failed ? 'alert' : 'status'} className={`w-[500px] text-sm ${failed ? 'font-semibold text-error' : 'text-muted'}`}>
        {note}
      </p>
      <div className="flex gap-5">{children}</div>
    </div>
  )
}
