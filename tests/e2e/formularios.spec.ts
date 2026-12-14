// Formularios bajo condiciones malas: vacíos, inválidos, sin conexión, servidor
// caído, respuesta rota y doble clic. Ninguna acción del servidor sale del
// navegador (ver support/guard.ts).
import type { Page } from '@playwright/test'
import { test, expect, type ServerActionMode } from './support/guard'

// El encargo es un armador (13/12/2026): prenda → lana → colores → talle →
// "¿Cómo seguimos?". Los datos de contacto aparecen solo con "Dejar mis datos",
// y ese es el único camino que llama al servidor (WhatsApp abre el chat).
async function armarHastaLosDatos(page: Page) {
  await page.goto('/encargo')
  const main = page.getByRole('main')
  await main.locator('#armar-prenda').selectOption('otra')
  await main.getByRole('textbox', { name: 'Tu idea' }).fill('Un cardigan verde corto')
  await main.getByRole('radio', { name: 'A medida' }).click()
  await main.getByRole('radio', { name: /dejar mis datos/i }).click()
  return main.getByRole('button', { name: /enviar mi encargo|enviando/i })
}

test.describe('encargo', () => {
  test('valida sin mandar nada al servidor', async ({ page, guard }) => {
    const enviar = await armarHastaLosDatos(page)
    const alerta = page.getByRole('main').getByRole('alert')
    await enviar.click()
    await expect(alerta).toContainText(/llamás/i)
    await page.getByRole('textbox', { name: 'Tu nombre' }).fill('   ')
    await enviar.click()
    await expect(alerta).toContainText(/llamás/i)
    await page.getByRole('textbox', { name: 'Tu nombre' }).fill('Ana 🧶')
    await enviar.click()
    await expect(alerta).toContainText(/whatsapp|mail/i)
    await page.getByRole('textbox', { name: /tu mail/i }).fill('ana@@correo')
    await enviar.click()
    await expect(alerta).toContainText(/mail/i)
    expect(guard.serverActions()).toBe(0)
  })

  test('sin prenda ni talle, el botón de WhatsApp avisa qué falta y no abre nada', async ({ page, guard }) => {
    await page.goto('/encargo')
    await page.getByRole('main').getByRole('link', { name: /mandar mi encargo por whatsapp/i }).click({ force: true })
    await expect(page.getByRole('main').getByRole('alert')).toContainText(/prenda/i)
    expect(guard.whatsappUrl()).toBeFalsy()
  })

  test('los campos ayudan en el celular: teclado, autocompletado y topes', async ({ page }) => {
    await armarHastaLosDatos(page)
    const nombre = page.getByRole('textbox', { name: 'Tu nombre' })
    const wa = page.getByRole('textbox', { name: 'Tu WhatsApp' })
    const mail = page.getByRole('textbox', { name: /tu mail/i })
    await expect(nombre).toHaveAttribute('autocomplete', 'name')
    await expect(nombre).toHaveAttribute('maxlength', '80')
    await expect(wa).toHaveAttribute('type', 'tel')
    await expect(wa).toHaveAttribute('autocomplete', 'tel')
    await expect(mail).toHaveAttribute('autocomplete', 'email')
  })

  const fallas: [ServerActionMode, string][] = [
    ['abort', 'sin conexión'],
    ['error-500', 'el servidor responde 500'],
    ['garbage', 'la respuesta llega rota'],
  ]
  for (const [modo, desc] of fallas) {
    test(`${desc}: avisa y no pierde lo escrito`, async ({ page, guard }) => {
      guard.setServerActionMode(modo)
      const enviar = await armarHastaLosDatos(page)
      await page.getByRole('textbox', { name: 'Tu nombre' }).fill('Prueba QA')
      await page.getByRole('textbox', { name: 'Tu WhatsApp' }).fill('099123456')
      await page.getByRole('textbox', { name: 'Detalles' }).fill('Talle M, para marzo')
      await enviar.click()
      await expect(page.getByRole('main').getByRole('alert')).toContainText(/no se pudo/i)
      await expect(page.getByText(/no cargó/i)).toHaveCount(0)
      await expect(page.getByRole('textbox', { name: 'Tu nombre' })).toHaveValue('Prueba QA')
      await expect(page.getByRole('textbox', { name: 'Detalles' })).toHaveValue(/para marzo/)
      await expect(enviar).toBeEnabled()
    })
  }

  test('tres clics con la red lenta mandan un solo encargo', async ({ page, guard }) => {
    guard.setServerActionMode('slow-abort')
    const enviar = await armarHastaLosDatos(page)
    await page.getByRole('textbox', { name: 'Tu nombre' }).fill('Prueba QA')
    await page.getByRole('textbox', { name: 'Tu WhatsApp' }).fill('099123456')
    await enviar.click()
    await enviar.click({ force: true }).catch(() => {})
    await enviar.click({ force: true }).catch(() => {})
    await expect(enviar).toBeDisabled()
    await expect(page.getByRole('main').getByRole('alert')).toContainText(/no se pudo/i, { timeout: 8000 })
    expect(guard.serverActions()).toBe(1)
  })
})

test('estado del encargo sin conexión: avisa y no rompe la página', async ({ page, guard }) => {
  guard.setServerActionMode('abort')
  await page.goto('/encargo/estado')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/estado de tu encargo/i)
  await page.getByRole('textbox', { name: /código/i }).fill('DAH-ZZZZZZ')
  await page.getByRole('button', { name: /buscar/i }).last().click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText(/conexión/i)
  await expect(page.getByText(/no cargó/i)).toHaveCount(0)
})

test('lista VIP del pie sin conexión: no dice que se anotó', async ({ page, guard }) => {
  guard.setServerActionMode('abort')
  await page.goto('/')
  const footer = page.locator('footer')
  const input = footer.locator('input[type="email"]').first()
  await input.scrollIntoViewIfNeeded()
  await input.fill('qa@ejemplo.com')
  await footer.locator('form button[type="submit"]').first().click()
  await expect(footer).toContainText(/no pudimos anotarte/i)
  await expect(footer).not.toContainText(/¡lista!/i)
  await expect(page.getByText(/no cargó/i)).toHaveCount(0)
})

test('tejedoras: el formulario vacío avisa sin enviar', async ({ page, guard }) => {
  await page.goto('/tejedoras')
  const enviar = page.getByRole('main').locator('form button[type="submit"]')
  await enviar.scrollIntoViewIfNeeded()
  await enviar.click()
  await expect(page.getByRole('main').getByRole('alert').first()).toBeVisible()
  expect(guard.serverActions()).toBe(0)
})
