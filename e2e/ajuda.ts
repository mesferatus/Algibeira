import { expect, type Page } from '@playwright/test'

/** passa pelas boas-vindas; sem exemplos, começa com R$ 1.000,00 na conta */
export async function entrar(page: Page, exemplos = false) {
  await page.goto('/')
  const ob = page.getByRole('dialog', { name: 'Boas-vindas' })
  await ob.getByLabel('Seu nome').fill('Duda')
  await ob.getByRole('button', { name: 'Continuar' }).click()
  await expect(ob.getByText('Escolha seu tema')).toBeVisible()
  await ob.getByRole('button', { name: 'Continuar' }).click()
  if (exemplos) await ob.getByRole('button', { name: /Com exemplos/ }).click()
  else await ob.getByLabel('Saldo de hoje').fill('100000')
  await ob.getByRole('button', { name: 'Começar ✨' }).click()
  await expect(ob).toBeHidden()
}
export async function ir(page: Page, nome: string) {
  const nav = page.getByRole('navigation', { name: 'Telas' }), b = nav.getByRole('button', { name: nome, exact: true })
  if (await b.isVisible()) await b.click()
  else { await nav.getByRole('button', { name: /^Mais/ }).click(); await page.locator('.sheet').getByRole('button', { name: new RegExp(nome) }).click() }
  await expect(page.locator('.sheet')).toHaveCount(0)
  // no celular a saudação do Início fica na barra de cima, então lá o sinal é o cartão do saldo
  await expect(nome === 'Início' ? page.getByText('Quanto eu tenho') : page.getByRole('heading', { level: 1, name: nome })).toBeVisible()
}
export const janela = (page: Page) => page.locator('.overlay .modal').last()
