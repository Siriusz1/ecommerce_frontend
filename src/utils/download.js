// Entrega um arquivo de texto montado no navegador.
export function downloadText(name, text, type = 'text/plain') {
  // BOM: o Excel e o Bloco de Notas abrem com os acentos certos.
  const url = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: `${type};charset=utf-8` }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char])

// Abre a impressão do navegador só com a tabela (lá, "Salvar como PDF" gera o arquivo).
export function printTable({ title, subtitle, columns, rows, footer }) {
  const line = (cells, tag) => `<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.srcdoc = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>body{font:14px sans-serif;color:#472421;margin:32px}h1{font:600 24px Georgia,serif;margin:0 0 4px}p{color:#7a6460}
    table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #d9d5b5}
    tfoot td{font-weight:700}</style>
    <h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p>
    <table><thead>${line(columns, 'th')}</thead><tbody>${rows.map((row) => line(row, 'td')).join('')}</tbody>${footer ? `<tfoot>${line(footer, 'td')}</tfoot>` : ''}</table>`
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove()
    frame.contentWindow.print()
  }
  document.body.append(frame)
}
