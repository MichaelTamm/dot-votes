import { doc, getDoc, updateDoc } from "firebase/firestore";
import { expect, loginWithGoogle, test } from "./fixtures";

test("1. Startseite - Code-Eingabe leitet zum Vote-View weiter", async ({
  page,
  activePollCode,
}) => {
  // Navigate to homepage
  await page.goto("/");
  await expect(page.locator('h1:has-text("dot-votes")')).toBeVisible();

  // Verify both columns are present
  await expect(page.locator("#join_section")).toBeVisible();
  await expect(page.locator("#create_section")).toBeVisible();

  // Type the code of an existing poll
  const codeInput = page.locator("#vote-code");
  await codeInput.fill(activePollCode);

  // Submit form (click "Teilnehmen")
  await page.click("#submit-code-btn");

  // Should redirect to the Vote-View of that poll
  await expect(page).toHaveURL(`/abstimmung/${activePollCode}`);

  // Verify we are indeed on the voting page of that poll
  await expect(page.locator("#vote-poll-title")).toContainText(
    "Performance Optimierung Q4",
  );
});

test('2. Startseite - "Los geht\'s" leitet zur Anmeldung und dann zum Dashboard weiter', async ({
  page,
  pollOwner,
  activePollCode,
  closedPollCode,
}) => {
  await page.goto("/");

  // Click "Los geht's ..." to trigger auth flow
  await page.click("#start-create-btn");

  // React-admin's AuthProvider intercepts and redirects to /login
  await expect(page).toHaveURL(/.*\/login/);

  // Click Google Login
  await loginWithGoogle(page, pollOwner);

  // Successfully logged in, redirects to main dot-votes list (Dashboard)
  await expect(page).toHaveURL("/aktuelle-abstimmungen");
  await expect(page.locator('h4:has-text("Deine Abstimmungen")')).toBeVisible();

  // Verify polls are rendered in the datagrid list
  await expect(page.locator(`text=${activePollCode}`)).toBeVisible();
  await expect(page.locator(`text=${closedPollCode}`)).toBeVisible();
  await expect(page.locator("text=Performance Optimierung Q4")).toBeVisible();
  await expect(
    page.locator("text=Muster-Abstimmung (Abgeschlossen)"),
  ).toBeVisible();
});

test('3. Dashboard - "Präsentieren" Button öffnet den Show-View', async ({
  page,
  pollOwner,
  activePollCode,
}) => {
  // Pre-log in by navigating directly to dot-votes
  await page.goto("/aktuelle-abstimmungen");

  // Log in
  await loginWithGoogle(page, pollOwner);

  await expect(page.locator('h4:has-text("Deine Abstimmungen")')).toBeVisible();

  // Click "Präsentieren" on the active poll
  await page.click(`#present-btn-${activePollCode}`);

  // Should redirect to present screen
  await expect(page).toHaveURL(`/present/${activePollCode}`);
  await expect(page.locator("#present-poll-title")).toContainText(
    "Performance Optimierung Q4",
  );

  // Verify QR Code image is generated and visible
  await expect(page.locator("#qr-code-img")).toBeVisible();
  await expect(page.locator("#present-voting-code")).toContainText(activePollCode);
});

test("4. Formular - Erstellen einer neuen Abstimmung", async ({
  page,
  pollOwner,
}) => {
  await page.goto("/aktuelle-abstimmungen/create");

  // Fill login
  await loginWithGoogle(page, pollOwner);

  // Wait for form to load
  await expect(page.locator("#poll-title-input")).toBeVisible();

  // Fill Title and Dots per Voter
  await page.fill("#poll-title-input", "Neues Team-Meeting Q1");
  await page.fill("#poll-dots-input", "3");

  // Fill Option titles
  await page.fill("#option-title-0", "Vorschlag Eins");
  await page.fill("#option-desc-0", "Beschreibung für Vorschlag Eins");

  // A missing option title is reported
  await page.click('button[type="submit"]');
  await expect(page.getByText("Jede Option benötigt mindestens einen Titel.")).toBeVisible();

  await page.fill("#option-title-1", "Vorschlag Zwei");

  // Add a third option
  await page.click("#add-option-btn");
  await page.fill("#option-title-2", "Vorschlag Drei");

  // Submit form (Save button)
  await page.click('button[type="submit"]');

  // Should redirect back to list and show the new poll
  await expect(page).toHaveURL("/aktuelle-abstimmungen");
  await expect(page.locator("text=Neues Team-Meeting Q1")).toBeVisible();
});

test("5. Vote-View - Interaktive Dot-Vergabe, Zurücknehmen und Abschluss", async ({
  page,
  pollOwner,
  activePollCode,
}) => {
  // Open voting view directly
  await page.goto(`/abstimmung/${activePollCode}`);

  // Verify title and instruction text
  await expect(page.locator("#vote-poll-title")).toContainText(
    "Performance Optimierung Q4",
  );
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast noch 5 Dots",
  );

  // Click first card to assign a dot (Lazy Loading)
  await page.click("#vote-option-card-0");
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast noch 4 Dots",
  );
  await expect(page.locator("#vote-option-badge-0")).toContainText("1");

  // Click first card again to assign another dot
  await page.click("#vote-option-card-0");
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast noch 3 Dots",
  );
  await expect(page.locator("#vote-option-badge-0")).toContainText("2");

  // Click second card to assign a dot (Bundle Splitting)
  await page.click("#vote-option-card-1");
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast noch 2 Dots",
  );
  await expect(page.locator("#vote-option-badge-1")).toContainText("1");

  // Click "Dot zurücknehmen" (Take back dot)
  await page.click("#take-back-dot-btn");

  // Remaining dots should go back up, second card score is 0
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast noch 3 Dots",
  );
  await expect(page.locator("#vote-option-badge-1")).toContainText("0");

  // Allocate remaining dots to fill all 5
  await page.click("#vote-option-card-1"); // +1
  await page.click("#vote-option-card-1"); // +2
  await page.click("#vote-option-card-2"); // +3 (Image Compression)

  // All 5 dots allocated
  await expect(page.locator("#instruction-text")).toContainText(
    "Du hast alle Dots vergeben",
  );
  await expect(page.locator("#footer-dots-counter")).toContainText(
    "5 / 5 Dots",
  );

  // Click "Abstimmung abschließen (Fertig)"
  await page.click("#finalize-vote-btn");

  // Should transition to success screen with receipt
  await expect(page.locator("#vote-success-screen")).toBeVisible();
  await expect(page.locator("h2")).toContainText("Vielen Dank!");
});

test("6. Archiv - Abstimmung archivieren und wiederherstellen", async ({
  page,
  pollOwner,
  activePollCode,
  closedPollCode,
}) => {
  await page.goto("/aktuelle-abstimmungen");
  await loginWithGoogle(page, pollOwner);

  // Archive the active poll
  const activePollRow = page.getByRole("row").filter({ hasText: activePollCode });
  await activePollRow.getByRole("button", { name: "Archivieren" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Möchtest du diese Abstimmung wirklich archivieren?");
  await dialog.getByRole("button", { name: "Bestätigen" }).click();
  await expect(activePollRow).toBeHidden();

  // Only the archived poll is listed in the archive
  await page.getByRole("menuitem", { name: "Archivierte Abstimmungen" }).click();
  await expect(page).toHaveURL("/archivierte-abstimmungen");
  await expect(activePollRow).toBeVisible();
  await expect(page.locator(`text=${closedPollCode}`)).toBeHidden();

  // Restore the poll by changing its status
  await activePollRow.getByRole("link", { name: "Bearbeiten" }).click();
  await page.click("#poll-status-select");
  await page.getByRole("option", { name: "Aktiv" }).click();
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL("/archivierte-abstimmungen");
  await expect(activePollRow).toBeHidden();

  await page.getByRole("menuitem", { name: "Aktuelle Abstimmungen" }).click();
  await expect(activePollRow).toBeVisible();
});

test("7. Dashboard - Sortierung nach Titel", async ({
  page,
  pollOwner,
  activePollCode,
  closedPollCode,
}) => {
  await page.goto("/aktuelle-abstimmungen");
  await loginWithGoogle(page, pollOwner);

  const codes = page.locator("tbody .font-mono");
  await page.getByRole("button", { name: "Titel" }).click();
  await expect(page).toHaveURL(/order=ASC/);
  await expect(codes).toHaveText([closedPollCode, activePollCode]);
  await page.getByRole("button", { name: "Titel" }).click();
  await expect(codes).toHaveText([activePollCode, closedPollCode]);
});

test("8. Vote-View - Fehlermeldung, wenn die anonyme Anmeldung deaktiviert ist", async ({
  page,
  activePollCode,
}) => {
  // The emulator always allows anonymous sign-in, so respond like Firebase does when it is disabled
  await page.route("**/accounts:signUp?*", (route) =>
    route.fulfill({
      status: 400,
      json: { error: { code: 400, message: "ADMIN_ONLY_OPERATION" } },
    }),
  );
  const consoleErrorPromise = page.waitForEvent("console", (message) =>
    message.text().includes("auth/admin-restricted-operation"),
  );

  await page.goto(`/abstimmung/${activePollCode}`);

  await consoleErrorPromise;
  await expect(page.getByText("Verbindung zum Server fehlgeschlagen.")).toBeVisible();
});

test("9. Vote-View - Angemeldeter Benutzer bleibt angemeldet und stimmt mit seinem Konto ab", async ({
  page,
  pollOwner,
  activePollCode,
}) => {
  await page.goto("/aktuelle-abstimmungen");
  await loginWithGoogle(page, pollOwner);
  await expect(page.getByText(activePollCode)).toBeVisible();

  await page.goto(`/abstimmung/${activePollCode}`);
  await page.click("#vote-option-card-0");
  await page.click("#finalize-vote-btn");
  await expect(page.getByText("Vielen Dank!")).toBeVisible();

  const ownVote = await getDoc(
    doc(pollOwner.firestore, "dot-votes", activePollCode, "dots", pollOwner.uid),
  );
  expect(ownVote.exists()).toBe(true);

  await page.goto("/aktuelle-abstimmungen");
  await expect(page.getByText(activePollCode)).toBeVisible();
});

test("10. Anmeldung - Anonymer Teilnehmer muss sich für den Admin-Bereich anmelden", async ({
  page,
  activePollCode,
}) => {
  await page.goto(`/abstimmung/${activePollCode}`);
  await expect(page.locator("#vote-poll-title")).toBeVisible();

  await page.goto("/aktuelle-abstimmungen");
  await expect(page.locator("#google-login-btn")).toBeVisible();
});

test("11. Optionen - Beschreibung wird als Markdown dargestellt", async ({
  page,
  pollOwner,
  activePollCode,
}) => {
  await updateDoc(doc(pollOwner.firestore, "dot-votes", activePollCode), {
    options: [
      {
        title: "Künstliche Intelligenz",
        description: "Erste Zeile\nZweite Zeile\n\n- **Neuronale Netze**\n- [Sprachmodelle](https://example.com)",
      },
      { title: "Betriebssysteme", description: "" },
    ],
  });

  for (const path of [`/abstimmung/${activePollCode}`, `/present/${activePollCode}`]) {
    await page.goto(path);
    await expect(page.locator("p", { hasText: "Erste Zeile" }).locator("br")).toHaveCount(1);
    await expect(page.getByRole("listitem")).toHaveCount(2);
    await expect(page.locator("strong", { hasText: "Neuronale Netze" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sprachmodelle" })).toBeVisible();
    await expect(page.getByText("Keine Beschreibung vorhanden.")).toBeVisible();
  }
});
