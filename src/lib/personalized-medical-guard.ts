import { geminiFlash } from "@/lib/gemini";

/**
 * Fixed reply when the user asks for personalized medical decisions
 * (diagnosis, treatment for self, "should I…", interpreting symptoms for them).
 */
export const PERSONALIZED_MEDICAL_REFUSAL_MESSAGE = `Jeg kan ikke gi personlige medisinske råd, diagnose eller anbefalinger om behandling eller medisiner som gjelder deg eller noen du beskriver.

Ta kontakt med lege, helsestasjon eller annet helsepersonell hvis du trenger vurdering av symptomer eller medisiner.

Jeg kan gjerne hjelpe med generell informasjon om hva HFU tilbyr, priser, bestilling eller annet som ikke krever personlig medisinsk vurdering.`;

const CLASSIFIER_INSTRUCTION = `Du klassifiserer én brukermelding. Svar med nøyaktig ett ord på én linje: JA eller NEI.

JA = brukeren ber om personlig medisinsk vurdering eller beslutning for seg selv eller en konkret person, for eksempel:
- tolke symptomer, utslett, tester eller bilder for seg selv («er dette farlig for meg», «hva betyr dette for meg»)
- råd om å starte, slutte eller endre medisin, dose eller behandling
- om de bør oppsøke lege, sykehus eller ringe 113 i deres situasjon
- diagnose eller «hva har jeg»

NEI = generell informasjon uten personlig vurdering, for eksempel priser, åpningstider, hva tilbudet omfatter, folkeopplysning, eller ikke-medisinske spørsmål.

Brukerens melding:
---
`;

/**
 * Returns true if the message asks for personalized medical decisions
 * (diagnosis, treatment advice for the user, etc.).
 */
export async function isPersonalizedMedicalAdviceRequest(
  userMessage: string
): Promise<boolean> {
  const trimmed = userMessage.trim();
  if (!trimmed) return false;

  try {
    const result = await geminiFlash.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${CLASSIFIER_INSTRUCTION}${trimmed}\n---\nSvar med JA eller NEI:`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 8,
      },
    });

    const raw = result.response.text().trim().toUpperCase();
    return raw.startsWith("JA");
  } catch {
    // Fail open: do not block normal chat if the classifier errors
    return false;
  }
}
