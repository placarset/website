# placarset.com – Regeln für Claude

Statische Landingpage für Placarset (GitHub Pages, Domain placarset.com). Alles im Repo-Root wird live veröffentlicht.

## Vorrang vor allen Skills
Die Design-Skills unter `.claude/skills/` sind Werkzeuge. Wo ein Skill etwas anderes sagt, gelten diese Regeln:

1. **Keine externen Requests auf der Live-Seite.** Keine CDNs, keine Google Fonts, keine eingebetteten Dienste, keine Tracker, keine Cookies. Schriften und Skripte werden selbst gehostet (`assets/`). Grund: DSGVO, die Seite soll rechtlich 100 % sauber sein.
2. **Keine neue Bibliothek (z. B. GSAP, Three.js, ThreeUI) in die Live-Seite einbauen, ohne dass Julian es vorher freigibt.** Wenn freigegeben: lokal in `assets/` ablegen, Lizenz prüfen, Datenschutzerklärung prüfen.
3. **Marke kommt aus dem Brandbook, nicht vom Skill.** Keine vom Skill "gewürfelten" Paletten, Schriftpaare oder Design-Richtungen. Farben: Babyblau #A9CCEB, Bordeaux #5E1A2C, Hellblau #D7E7F5, Eisweiß #EEF5FB (+ Pink, Beigegrau, Cremeweiß). Schriften: Familjen Grotesk (Haupt), Instrument Serif Italic (Slogan), Bricolage Grotesque (nur große Statements). Logo nur Julians eigenes.
4. **Keine Stockfotos** aus Skill-Bibliotheken auf der Seite. Echte Bilder liefert Julian.
5. **Julian liefert die kreativen Ideen.** Nicht ungefragt eigene Entwürfe/Richtungen vorlegen; fragen, was er möchte, Optionen mit Empfehlung geben, dann umsetzen.
6. **Ton:** duzen, direkt, locker, ehrlich. Slogan "Wear what works.", Kampagnen-Line "Set happens.". Keine Werbung, kein Kaufdruck.
7. **Impeccable:** Telemetrie ist aus (`.impeccable/config.json`). Keine Hooks installieren, nichts an impeccable.style senden, `IMPECCABLE_OFFLINE=1` bevorzugen.
8. Skill-Ordner (`.claude/`, `.impeccable/`) nie aus HTML-Seiten verlinken.

Herkunft und Lizenzen der Skills: `.claude/skills/QUELLEN.md`.
