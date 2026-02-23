import { expect, test } from '@playwright/test'

test.describe('Planner mobile UX', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('renders planner sections without horizontal overflow', async ({ page }) => {
        await page.route('**/api/goals/tree*', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    goals: [
                        {
                            id: 'goal-1',
                            title: 'TOEFL 100 in 3 months',
                            level: 'yearly',
                            progress: 12,
                            children: [
                                {
                                    id: 'goal-1-1',
                                    title: 'Weekly listening drill',
                                    level: 'monthly',
                                    progress: 20,
                                    children: [],
                                },
                            ],
                        },
                    ],
                }),
            })
        })

        await page.route('**/api/daily*', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    plan: {
                        id: 'plan-1',
                        time_blocks: [
                            { start: '10:00', end: '10:50', task_title: 'Listening warm-up', type: 'focus' },
                            { start: '10:50', end: '11:00', task_title: 'Break', type: 'break' },
                            { start: '11:00', end: '11:50', task_title: 'Reading sprint', type: 'focus' },
                        ],
                    },
                }),
            })
        })

        await page.goto('/planner')

        await expect(page.getByRole('heading', { name: 'Engine Planner' })).toBeVisible()
        await expect(page.getByRole('heading', { name: '1. Goal Architect' })).toBeVisible()
        await expect(page.getByRole('heading', { name: '2. Goal Hierarchy' })).toBeVisible()
        await expect(page.getByText("Today's The One Thing")).toBeVisible()

        const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
        expect(hasOverflow).toBeFalsy()
    })
})
