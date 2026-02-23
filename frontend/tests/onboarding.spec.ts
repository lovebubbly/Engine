import { expect, test } from '@playwright/test'

test.describe('Onboarding flow', () => {
    test('copies prompt, accepts pasted profile, and redirects to planner', async ({ page }) => {
        await page.route('**/api/settings/onboarding', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    message: 'Onboarding profile saved',
                    profile: {
                        job_title: 'Product Engineer',
                        core_goals: ['Launch MVP'],
                        procrastination_triggers: ['Ambiguous task start'],
                        preferred_tone: 'Direct and concise',
                    },
                }),
            })
        })

        await page.goto('/onboarding')

        await expect(page.getByText('AI Memory Extraction')).toBeVisible()
        await expect(page.getByText('Cold Start 없이 바로 시작')).toBeVisible()

        await page.getByRole('button', { name: 'Copy Prompt' }).click()
        await page.getByRole('button', { name: '다음 단계' }).click()

        const textarea = page.getByLabel('LLM에서 생성된 JSON 프로필을 붙여넣어 주세요')
        await textarea.fill(
            JSON.stringify({
                job_title: 'Product Engineer',
                core_goals: ['Launch MVP'],
                procrastination_triggers: ['Ambiguous task start'],
                preferred_tone: 'Direct and concise',
            })
        )

        await page.getByRole('button', { name: 'Save Profile & Start' }).click()

        await expect(page.getByText('프로필 저장 완료')).toBeVisible()
        await expect(page).toHaveURL(/\/planner$/)
    })
})
