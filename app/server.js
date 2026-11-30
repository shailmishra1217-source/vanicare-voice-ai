require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/process-voice', async (req, res) => {
  const { transcript, mode } = req.body;
  if (!transcript) return res.status(400).json({ error: 'Transcript is required' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      structuredData: {
        patientDetails: "Ramesh Kumar, 45 / Male (Demo Mode)",
        chiefComplaints: ["Vertigo / Dizziness (3 days)", "Nausea on waking"],
        clinicalNotes: "Patient reports positional vertigo and nausea since 3 days. Vestibular evaluation advised.",
        recommendedDiagnostics: ["VNG (Videonystagmography)", "Cold Caloric Test", "CBC & Fasting Blood Sugar"],
        patientExplanationHinglish: "Aapko 3 din se chakkar aur ulti jaisa mehsoos ho raha hai. Iski sahi jaanch ke liye VNG, Cold Caloric aur basic blood test ki salah di gayi hai."
      }
    });
  }

  try {
    const prompt = `You are VaniCare AI, a voice-first clinical assistant for Indian clinics and diagnostic centers.
Input dictated via Wispr Flow (${mode || 'Clinical Intake'}): "${transcript}"
Convert this raw Hinglish/Hindi/English voice input into a clean JSON object with keys: "patientDetails", "chiefComplaints" (array), "clinicalNotes", "recommendedDiagnostics" (array), "patientExplanationHinglish". Return ONLY valid JSON.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }
    );
    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    res.json({ structuredData: JSON.parse(rawText.replace(/```json|```/g, '').trim()) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process voice note' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`VaniCare running on http://localhost:${PORT}`));
