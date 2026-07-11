import { test, expect } from '@playwright/test';

test.describe('DotVote - Feature Tests (Offline Mock Mode)', () => {

  test('1. Startseite - Code-Eingabe leitet zum Vote-View weiter', async ({ page }) => {
    // Navigate to homepage in mock mode
    await page.goto('/?mock=true');
    await expect(page.locator('h1:has-text("DotVote")')).toBeVisible();

    // Verify both columns are present
    await expect(page.locator('#join_section')).toBeVisible();
    await expect(page.locator('#create_section')).toBeVisible();

    // Type a mock-supported poll code (123456)
    const codeInput = page.locator('#vote-code');
    await codeInput.fill('123456');

    // Submit form (click "Teilnehmen")
    await page.click('#submit-code-btn');

    // Should redirect to Vote-View for 123456
    await expect(page).toHaveURL(/.*\/vote\/123456/);
    
    // Verify we are indeed on the voting page of that poll
    await expect(page.locator('#vote-poll-title')).toContainText('Performance Optimierung Q4');
  });

  test('2. Startseite - "Los geht\'s" leitet zur Anmeldung und dann zum Dashboard weiter', async ({ page }) => {
    await page.goto('/?mock=true');

    // Click "Los geht's ..." to trigger auth flow
    await page.click('#start-create-btn');

    // React-admin's AuthProvider intercepts and redirects to /login
    await expect(page).toHaveURL(/.*\/login/);

    // Enter email credentials
    await page.fill('input[type="email"]', 'admin@dotvotes.de');
    await page.fill('input[type="password"]', 'any-password');
    await page.click('button[type="submit"]');

    // Successfully logged in in mock mode, redirects to main dot-votes list (Dashboard)
    await expect(page).toHaveURL(/.*\/dot-votes/);
    await expect(page.locator('h4:has-text("Deine Abstimmungen")')).toBeVisible();

    // Verify mock polls are rendered in the datagrid list
    await expect(page.locator('text=Performance Optimierung Q4')).toBeVisible();
    await expect(page.locator('text=Muster-Abstimmung (Abgeschlossen)')).toBeVisible();
  });

  test('3. Dashboard - "Präsentieren" Button öffnet den Show-View', async ({ page }) => {
    // Pre-log in by navigating directly to dot-votes in mock mode
    await page.goto('/dot-votes?mock=true');
    
    // Log in
    await page.fill('input[type="email"]', 'admin@dotvotes.de');
    await page.fill('input[type="password"]', 'any-password');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h4:has-text("Deine Abstimmungen")')).toBeVisible();

    // Click "Präsentieren" on the first item (id: 123456)
    await page.click('#present-btn-123456');

    // Should redirect to present screen
    await expect(page).toHaveURL(/.*\/present\/123456/);
    await expect(page.locator('#present-poll-title')).toContainText('Performance Optimierung Q4');
    
    // Verify QR Code image is generated and visible
    await expect(page.locator('#qr-code-img')).toBeVisible();
    await expect(page.locator('#present-voting-code')).toContainText('123456');
  });

  test('4. Formular - Erstellen einer neuen Abstimmung', async ({ page }) => {
    await page.goto('/dot-votes/create?mock=true');

    // Fill login
    await page.fill('input[type="email"]', 'admin@dotvotes.de');
    await page.fill('input[type="password"]', 'any-password');
    await page.click('button[type="submit"]');

    // Wait for form to load
    await expect(page.locator('#poll-title-input')).toBeVisible();

    // Fill Title and Dots per Voter
    await page.fill('#poll-title-input', 'Neues Team-Meeting Q1');
    await page.fill('#poll-dots-input', '3');

    // Fill Option titles
    await page.fill('#option-title-0', 'Vorschlag Eins');
    await page.fill('#option-desc-0', 'Beschreibung für Vorschlag Eins');
    
    await page.fill('#option-title-1', 'Vorschlag Zwei');

    // Add a third option
    await page.click('#add-option-btn');
    await page.fill('#option-title-2', 'Vorschlag Drei');

    // Submit form (Save button)
    await page.click('button[type="submit"]');

    // Should redirect back to list and show the new poll
    await expect(page).toHaveURL(/.*\/dot-votes/);
    await expect(page.locator('text=Neues Team-Meeting Q1')).toBeVisible();
  });

  test('5. Vote-View - Interaktive Dot-Vergabe, Zurücknehmen und Abschluss', async ({ page }) => {
    // Open voting view directly
    await page.goto('/vote/123456?mock=true');
    
    // Verify title and instruction text
    await expect(page.locator('#vote-poll-title')).toContainText('Performance Optimierung Q4');
    await expect(page.locator('#instruction-text')).toContainText('Du hast noch 5 Dots');

    // Click first card to assign a dot (Lazy Loading)
    await page.click('#vote-option-card-0');
    await expect(page.locator('#instruction-text')).toContainText('Du hast noch 4 Dots');
    await expect(page.locator('#vote-option-badge-0')).toContainText('1');

    // Click first card again to assign another dot
    await page.click('#vote-option-card-0');
    await expect(page.locator('#instruction-text')).toContainText('Du hast noch 3 Dots');
    await expect(page.locator('#vote-option-badge-0')).toContainText('2');

    // Click second card to assign a dot (Bundle Splitting)
    await page.click('#vote-option-card-1');
    await expect(page.locator('#instruction-text')).toContainText('Du hast noch 2 Dots');
    await expect(page.locator('#vote-option-badge-1')).toContainText('1');

    // Click "Dot zurücknehmen" (Take back dot)
    await page.click('#take-back-dot-btn');
    
    // Remaining dots should go back up, second card score is 0
    await expect(page.locator('#instruction-text')).toContainText('Du hast noch 3 Dots');
    await expect(page.locator('#vote-option-badge-1')).toContainText('0');

    // Allocate remaining dots to fill all 5
    await page.click('#vote-option-card-1'); // +1
    await page.click('#vote-option-card-1'); // +2
    await page.click('#vote-option-card-2'); // +3 (Image Compression)
    
    // All 5 dots allocated
    await expect(page.locator('#instruction-text')).toContainText('Du hast alle Dots vergeben');
    await expect(page.locator('#footer-dots-counter')).toContainText('5 / 5 Dots');

    // Click "Abstimmung abschließen (Fertig)"
    await page.click('#finalize-vote-btn');

    // Should transition to success screen with receipt
    await expect(page.locator('#vote-success-screen')).toBeVisible();
    await expect(page.locator('h2')).toContainText('Vielen Dank!');
  });

});
