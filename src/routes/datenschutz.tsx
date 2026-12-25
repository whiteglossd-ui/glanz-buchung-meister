import { heroText } from "@/components/hero-text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CookieSettingsButton } from "@/components/consent-banner";
import { LegalDocument } from "@/components/legal-document";
import { PageHero } from "@/components/page-hero";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/datenschutz")({
  component: PrivacyPage,
  head: () =>
    pageHead({
      title: `Datenschutzerklärung | ${site.name}`,
      description:
        "Informationen zur Verarbeitung personenbezogener Daten bei White-Gloss Detailing.",
      path: "/datenschutz",
    }),
});

function PrivacyPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt="Schwarzer BMW in Seitenansicht vor einem Holztor"
        kicker="Rechtliches"
        title="Datenschutzerklärung."
        lead="Welche personenbezogenen Daten wir verarbeiten, zu welchem Zweck und wie lange wir sie speichern."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Datenschutz" }]}
      />
      <LegalDocument>
        <section>
          <h2>{heroText("1. Verantwortlicher")}</h2>
          <address className="not-italic">
            <strong className="text-fg">{site.legalName}</strong>
            <br />
            Inhaber: {site.owner}
            <br />
            {site.street}
            <br />
            {site.postalCode} {site.city}
            <br />
            {site.country}
            <br />
            E-Mail: <a href={`mailto:${site.email}`}>{site.email}</a>
            <br />
            Telefon: <a href={site.phoneHref}>{site.phoneDisplay}</a>
          </address>
        </section>

        <section>
          <h2>2. Hosting und Server-Protokolle</h2>
          <p>
            Die Website wird von Hostinger International Limited (61 Lordou Vironos Street,
            6023 Larnaca, Zypern) bereitgestellt. Beim Aufruf können technisch erforderliche
            Angaben wie IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, übertragene Datenmenge,
            Referrer sowie Browser- und Betriebssystemangaben in Server-Protokollen verarbeitet
            werden. Die Verarbeitung dient der sicheren, stabilen und fehlerfreien Bereitstellung
            der Website.
          </p>
          <p>
            Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse liegt im
            sicheren Betrieb und in der technischen Stabilität dieses Internetangebots.
          </p>
        </section>

        <section>
          <h2>{heroText("3. Termin- und Buchungsanfragen")}</h2>
          <p>
            Wenn Sie den Online-Konfigurator nutzen, verarbeiten wir die von Ihnen eingegebenen
            Angaben. Dazu können Name, Telefonnummer, E-Mail-Adresse, Wunschtermin, Zeitfenster,
            Abholort, Marke, Modell, Baujahr und Fahrzeugart, Angaben zum Zustand, Paket,
            Zusatzleistungen und Hinweise gehören. Wir erhalten sie erst, wenn Sie die Anfrage
            absenden. Eine zufällige Kennung im Sitzungsspeicher Ihres Browsers verhindert, dass
            dieselbe Anfrage doppelt ankommt (§ 25 Abs. 2 Nr. 2 TDDDG). Die Daten werden
            zur Bearbeitung Ihrer Anfrage, zur Terminabstimmung und zur Vorbereitung eines möglichen
            Vertrags verwendet.
          </p>
          <p>
            Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen auf Ihre
            Anfrage). Die Anfrage ist unverbindlich. Ein Vertrag kommt erst mit unserer
            ausdrücklichen Zusage oder mit Arbeitsbeginn nach abgestimmtem Umfang zustande.
          </p>
        </section>

        <section>
          <h2>{heroText("3a. Fahrzeugauswahl, Hilfe und Fotoerkennung")}</h2>
          <p>
            Marke, Modell und Baujahr wählen Sie aus unserer eigenen Fahrzeugliste. Sie wird mit der
            Seite geladen. Die Auswahl und die Preisberechnung laufen in Ihrem Browser. Dafür fragen
            wir keinen Datenanbieter ab. Auch die Beschreibung Ihres Autos in eigenen Worten wertet
            nur Ihr Browser aus.
          </p>
          <p>
            Stellen Sie eine Frage an unsere automatische Hilfe, vergleicht unser Server sie mit
            unseren geprüften Antworten. Passt keine, kann er die Frage an die Gemini API von Google
            senden. Die KI sucht dann nur die passende Frage aus unserer Liste heraus. Erkennbare
            E-Mail-Adressen, Telefonnummern, Kennzeichen und Fahrgestellnummern entfernen wir vorher
            automatisch. Bitte geben Sie trotzdem keine persönlichen Daten ein. Wir speichern die
            Frage nicht. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse
            ist eine schnelle Antwort auf Ihre Frage.
          </p>
          <p>
            Bietet der Konfigurator die freiwillige Fotoerkennung an, nutzen wir sie nur mit Ihrer
            Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Ihr Browser verkleinert das Foto und entfernt
            dabei Standort und Kameradaten. Unser Server sendet es an die Gemini API von Google und
            erhält Marke und Modell zurück. Wir speichern das Foto nicht. Bitte wählen Sie ein Bild
            ohne Personen und ohne Kennzeichen. Ohne Einwilligung tragen Sie Ihr Auto einfach selbst
            ein. Sie können die Einwilligung mit Wirkung für die Zukunft widerrufen.
          </p>
          <p>
            Bei der Bearbeitung Ihrer Anfrage kann die Gemini API unsere Antwortentwürfe sprachlich
            glätten. Dafür senden wir den Entwurf und Ihre Nachricht ohne Ihren Namen, Ihre
            Kontaktdaten, Ihre Anschrift, das Kennzeichen und die Fahrgestellnummer. Ein Mensch prüft
            jeden Entwurf, bevor Sie ihn erhalten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.
            Unser berechtigtes Interesse ist eine zügige und verständliche Antwort.
          </p>
          <p>
            Anbieter der Gemini API ist die Google Cloud EMEA Limited, 70 Sir John Rogerson’s Quay,
            Dublin 2, Irland. Nach Angaben von Google werden Eingaben und Antworten 55 Tage
            aufbewahrt, um Missbrauch zu erkennen, und bei Nutzung im Europäischen Wirtschaftsraum
            nicht zur Verbesserung der Produkte verwendet. Eine Verarbeitung außerhalb der EU, auch
            in den USA, ist möglich. Mehr in den{" "}
            <a href="https://ai.google.dev/gemini-api/terms">{heroText("Nutzungsbedingungen der Gemini API")}</a>.
          </p>
          <p>
            Wir zählen, wie oft unsere Seite besucht, der Konfigurator genutzt und die Hilfe gefragt
            wird. Gespeichert werden nur Summen je Tag, ohne Cookie, ohne Kennung und ohne IP-Adresse.
            Zum Schutz vor Missbrauch hält unser Server Ihre IP-Adresse dabei nur im Arbeitsspeicher
            vor. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist der
            sichere Betrieb und eine verständliche Website.
          </p>
        </section>

        <section>
          <h2>4. Kontakt per E-Mail, Telefon oder WhatsApp</h2>
          <p>
            Bei einer Kontaktaufnahme verarbeiten wir Ihre Kontaktdaten und den Inhalt Ihrer
            Nachricht, um das Anliegen zu beantworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b
            DSGVO bei vorvertraglichen oder vertraglichen Anliegen und im Übrigen Art. 6 Abs. 1 lit.
            f DSGVO.
          </p>
        </section>

        <section>
          <h2>5. WhatsApp, Instagram und Drittländer</h2>
          <p>
            Die WhatsApp- und Instagram-Verweise auf dieser Website sind Links; es wird kein
            WhatsApp- oder Instagram-Skript in Ihrem Browser geladen. Wenn Sie einen solchen Link
            antippen, stellen Sie selbst eine Verbindung zu Meta Platforms Ireland Limited her.
            Dabei können Daten (etwa Gerät, IP-Adresse, die vorausgefüllte Nachricht) in die USA und
            andere Drittländer übermittelt werden. Es gelten die Datenschutzhinweise von WhatsApp
            bzw. Instagram. Für sensible Inhalte nutzen Sie Telefon oder E-Mail.
          </p>
          <p>
            Auch im Kontaktfenster und beim schwebenden WhatsApp-Button verwenden wir nur einen
            Link. Er lädt kein Widget und setzt kein Cookie.
          </p>
          <p>
            Wenn die WhatsApp-Anbindung im Betrieb aktiviert ist, übermittelt unser Server
            Buchungshinweise über die WhatsApp Cloud API an Meta und versendet sie als
            Vorlagennachrichten an die konfigurierte WhatsApp-Nummer des Inhabers. Dies erfolgt zur
            Bearbeitung von Buchungsanfragen und Änderungen auch ohne einen Klick auf einen
            WhatsApp-Link. Die Hinweise können die Vorgangsnummer, den Kundennamen, die
            Telefonnummer, die gewählte Leistung, Datum und Uhrzeit der Fahrzeugabgabe, eine
            gekürzte Notiz sowie die Art des Vorgangs, etwa eine Bestätigung oder Stornierung,
            enthalten. Bei Verschiebungen oder Stornierungen kann der bisherige Abgabetermin, bei
            Stornierungen außerdem deren Zeitpunkt enthalten sein.
          </p>
          <p>
            Diese Anbindung sendet keine WhatsApp-Nachrichten an Buchungskunden. Kundenhinweise und
            Terminerinnerungen werden bei eingerichtetem E-Mail-Versand per E-Mail versendet. Meta
            meldet Nachrichtenkennungen und Zustellstatus zurück, damit wir den Versand an den
            Inhaber nachvollziehen und Zustellfehler prüfen können. WhatsApp-Nachrichten bestätigen
            oder ändern keinen Termin; die Freigabe erfolgt persönlich im Betriebspanel.
          </p>
        </section>

        <section>
          <h2>6. Google Tag, Conversion-Tracking und Cookies</h2>
          <p>
            Auf dieser Website setzen wir den Google Tag (Google Ireland Limited, Gordon House,
            Barrow Street, Dublin 4, Irland; Tag-ID: AW-18384520682, ggf. zusätzlich eine
            Google-Analytics-4-Mess-ID) zur Erfolgsmessung unserer Google-Ads-Werbeanzeigen bzw.
            Besucherstatistik ein. Wenn Sie über eine Google-Anzeige auf unsere Website gelangen
            oder eine Terminanfrage bzw. Buchung abschließen, wird dies als Conversion erfasst, um
            die Effektivität unserer Anzeigen zu analysieren.
          </p>
          <p>
            Das Skript wird technisch erst geladen, nachdem Sie im Cookie-Banner „Akzeptieren“
            gewählt haben (§ 25 Abs. 1 TDDDG). Rechtsgrundlage für den Einsatz ist Ihre
            Einwilligung, Art. 6 Abs. 1 lit. a DSGVO. Wählen Sie „Ablehnen“, wird der Google Tag
            nicht geladen. Über „Cookie-Einstellungen“ im Fußbereich jeder öffentlichen Seite können
            Sie Ihre Auswahl jederzeit ändern. Mit „Einwilligung widerrufen“ wird die Einwilligung
            sofort auf abgelehnt gesetzt. Die Seite lädt anschließend neu, um bereits geladene
            Tracking-Skripte zu beenden. Erreichbare Google-Analyse- und Werbe-Cookies dieser
            Website werden dabei entfernt. Ohne erneute Zustimmung wird kein Google Tag geladen. Die
            Rechtmäßigkeit der Verarbeitung vor dem Widerruf bleibt unberührt.
          </p>
          <p>
            Nach Ihrer Einwilligung können Daten wie Ihre IP-Adresse und Gerätekennungen an Google
            übertragen und gegebenenfalls in die USA übermittelt werden. Google stützt solche
            Übermittlungen auf Standardvertragsklauseln der EU-Kommission.
          </p>
          <p>
            Das Meta-Pixel ist in Abschnitt 6b beschrieben, die gesonderte OpenAI-Anzeigenmessung in
            Abschnitt 6a.
          </p>
          <p>
            Technisch notwendige Speicherung kann im geschützten Betriebspanel zur Anmeldung und
            Sicherheit verwendet werden (Sitzung). Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.
          </p>
          <p>
            Die öffentlichen Anfrage- und Buchungsformulare bieten keinen Foto-Upload. Nach Ihrer
            Anfrage können Sie Fotos im geschützten Kundenbereich hochladen (Abschnitt 7). Wenn Sie
            uns Fotos per WhatsApp senden, gelten die Hinweise in den Abschnitten 4 und 5.
          </p>
          <p>
            Die Standortkarte zeigt zuerst ein eigenes Kartenbild. Erst wenn Sie „Google Maps laden
            – dabei werden Daten an Google übertragen“ antippen, wird Google Maps (Google Ireland
            Limited, Gordon House, Barrow Street, Dublin 4, Irland) in einem Rahmen geladen. Danach
            können Daten in die USA übermittelt werden (Standardvertragsklauseln von Google). Der
            Button „Google Maps“ öffnet Google in einem neuen Tab. Vor dem Klick stellt Ihr Browser
            keine Verbindung zu Google her. Rechtsgrundlage nach dem Klick ist Art. 6 Abs. 1 lit. a
            DSGVO.
          </p>
        </section>

        <section>
          <h2>{heroText("6a. Freiwillige OpenAI-Anzeigenmessung")}</h2>
          <p>
            Wenn Sie das gesonderte, freiwillige Häkchen in der Terminanfrage setzen, darf unser
            Server die erfolgreich gespeicherte Anfrage zur Erfolgsmessung unserer Anzeigen an
            OpenAI übermitteln. Übermittelt werden Ereignisart, Zeitpunkt, eine nicht im Klartext
            auf Ihre Anfrage verweisende Ereigniskennung, unsere Website-Adresse ohne
            Zusatzparameter und eine gegebenenfalls in der aktuellen Seitenadresse vorhandene
            Anzeigen-Klickkennung. Wir übermitteln dafür keine Kontakt- oder Fahrzeugangaben,
            Nachrichten, Kunden-IP-Adressen oder Browserkennungen und auch keine Hashwerte Ihrer
            Kontaktdaten. Wir laden kein OpenAI-Tracking-Skript in Ihren Browser.
          </p>
          <p>
            Ihre Auswahl gilt nur für diese Anfrage und wird nicht im Browser gespeichert. Ohne das
            Häkchen erfolgt diese Übermittlung nicht; die Anfrage bleibt möglich. Sie können das
            Häkchen vor dem Absenden entfernen. Für Fragen oder einen späteren Widerruf erreichen
            Sie uns über die oben genannten Kontaktdaten. Die Rechtmäßigkeit der Verarbeitung vor
            dem Widerruf bleibt unberührt. Informationen zur Verarbeitung durch OpenAI finden Sie in
            der{" "}
            <a href="https://openai.com/policies/privacy-policy/">{heroText("OpenAI-Datenschutzerklärung")}</a>.
          </p>
        </section>

        <section>
          <h2>{heroText("6b. Meta-Pixel")}</h2>
          <p>
            Mit Ihrer Einwilligung setzen wir das Meta-Pixel ein (Meta Platforms Ireland Limited,
            Merrion Road, Dublin 4, D04 X2K5, Irland; Datensatz-ID 1057840383604376). Es misst, wie gut
            unsere Werbeanzeigen auf Facebook und Instagram wirken. Erfasst werden Seitenaufrufe, der
            Aufruf unserer Paketseiten, eine erfolgreich gespeicherte Terminanfrage und Klicks auf
            Telefon- oder WhatsApp-Links. Mit diesen Ereignissen senden wir keine Kontakt- oder
            Fahrzeugangaben, keine Telefonnummern und keine Nachrichten. Wir nutzen keinen erweiterten
            Abgleich mit Kundendaten (Advanced Matching).
          </p>
          <p>
            Technisch erhält Meta dabei Angaben wie Ihre IP-Adresse, Browser- und Geräteangaben, die
            Adresse der aufgerufenen Seite und eine Pixel-Kennung. Das Pixel speichert dafür das
            Cookie _fbp (bis zu 90 Tage) und, wenn Sie über eine Meta-Anzeige kommen, das Cookie _fbc.
            Meta kann diese Daten Ihrem Facebook- oder Instagram-Konto zuordnen und für eigene Zwecke
            verwenden. Für das Erheben der Daten und ihre Übermittlung an Meta sind wir und Meta
            gemeinsam verantwortlich (Art. 26 DSGVO, „Zusatz für Verantwortliche“ von Meta). Für die
            weitere Verarbeitung ist Meta allein verantwortlich. Daten können in die USA übermittelt
            werden. Meta Platforms, Inc. ist nach dem EU-US Data Privacy Framework zertifiziert.
          </p>
          <p>
            Das Pixel wird erst geladen, nachdem Sie im Cookie-Banner „Akzeptieren“ gewählt haben
            (§ 25 Abs. 1 TDDDG). Rechtsgrundlage ist Ihre Einwilligung, Art. 6 Abs. 1 lit. a DSGVO.
            Ohne Einwilligung wird kein Meta-Skript geladen und kein Meta-Cookie gesetzt. Über
            „Cookie-Einstellungen“ können Sie die Einwilligung jederzeit widerrufen. Ist das Pixel
            geladen, lädt die Seite neu, das Pixel wird beendet und die Cookies _fbp und _fbc dieser
            Website werden entfernt. Die Rechtmäßigkeit der Verarbeitung vor dem Widerruf bleibt
            unberührt. Mehr in der{" "}
            <a href="https://www.facebook.com/privacy/policy/">{heroText("Datenschutzrichtlinie von Meta")}</a>{" "}
            und im{" "}
            <a href="https://www.facebook.com/legal/controller_addendum">{heroText("Zusatz für Verantwortliche")}</a>.
          </p>
        </section>

        <section>
          <h2>{heroText("7. Fahrzeugfotos und Zustandsmeldungen")}</h2>
          <p>
            Die öffentlichen Anfrage- und Buchungsformulare übermitteln Ihre Kontaktdaten,
            Fahrzeugangaben und Beschreibung an unser White-Gloss-Panel. Sie enthalten keinen
            Foto-Upload. Die freiwillige Fotoerkennung im Konfigurator (Abschnitt 3a) gehört nicht zur
            Anfrage. Name und E-Mail-Adresse ermöglichen die Zuordnung und den Zugang zu Ihrem
            Kundenkonto. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
          </p>
          <p>
            Nach Ihrer Anfrage können Sie Fotos und weitere unterstützte Dateien im geschützten
            Kundenbereich des Panels ergänzen. Die Dateien werden privat gespeichert und Ihrer
            Anfrage zugeordnet. Dateiname, Dateityp und Dateigröße werden ebenfalls gespeichert. Nur
            berechtigte Personen können auf die Dateien zugreifen. Wir verwenden sie zur
            Begutachtung, Angebotserstellung und Abstimmung der vereinbarten Leistungen.
          </p>
          <p>
            Neue Kunden erhalten zusammen mit der Eingangsbestätigung einen zeitlich begrenzten,
            einmaligen Link zur Passwortvergabe. Ein bestehendes Passwort wird dabei nicht
            zurückgesetzt. Danach erfolgt die Anmeldung mit E-Mail-Adresse und selbst gewähltem
            Passwort. Das Konto bleibt bestehen; Sitzungen und Einrichtungslinks sind zeitlich
            begrenzt. Eine sichere Wiederherstellung steht im Kundenbereich zur Verfügung.
          </p>
          <p>
            Bereits gespeicherte Kundenfotos und Dokumente werden durch diese Umstellung nicht
            gelöscht. Sie bleiben geschützt. Für ihre Speicherdauer gilt Abschnitt 10.
          </p>
        </section>

        <section>
          <h2>8. Betriebspanel (nur intern)</h2>
          <p>
            Die Anmeldung zum Betriebspanel ist ausschließlich für den Inhaber und beauftragte
            Mitarbeiter bestimmt. Sie erfolgt per E-Mail und Passwort oder über Google (Google
            Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland). Google-Anmeldung ist
            nur für Adressen @white-gloss.de und ausdrücklich freigeschaltete Postfächer zulässig.
            Der Anmeldeanbieter X (Twitter) ist nicht aktiv. Öffentliche Besucher können dort kein
            Konto einrichten.
          </p>
        </section>

        <section>
          <h2>9. Empfänger</h2>
          <p>
            Unsere Bewertungslinks führen zu unserem Unternehmensprofil bei Google. Erst beim Öffnen
            eines solchen Links verbindet sich Ihr Browser mit Google. Wenn Rezensionen direkt auf
            unserer Website angezeigt werden, ruft unser Server die öffentlichen Angaben von Google
            ab und hält sie für höchstens eine Stunde im Arbeitsspeicher bereit. Dabei werden keine
            Besucherdaten an Google übermittelt. Angezeigt werden Autorenname, Bewertung,
            Rezensionstext und Veröffentlichungsdatum; Profilbilder werden nicht geladen.
          </p>
          <p>
            Hostinger International Limited stellt das Hosting bereit. Anfragen und Termine werden
            von White-Gloss Detailing bearbeitet. Fahrzeugfotos, die Sie im geschützten
            White-Gloss-Kundenbereich hochladen, werden dort gespeichert. Soweit ältere
            Fahrzeugfotos noch aus dem früheren Website-Upload gespeichert sind, können sie im
            damaligen privaten Supabase-Speicher liegen. Wenn der E-Mail-Versand eingerichtet ist, werden
            Benachrichtigungen über Resend versendet; dabei werden Empfängeradresse, Betreff und
            Nachrichteninhalt an den Versanddienst übermittelt. Wenn die WhatsApp-Anbindung im
            Betrieb aktiviert ist, erhält Meta zusätzlich die in Abschnitt 5 beschriebenen
            Buchungshinweise zur Zustellung an den Inhaber.
          </p>
          <p>
            Für die Hilfe, die freiwillige Fotoerkennung und Antwortentwürfe setzen wir die Gemini API
            der Google Cloud EMEA Limited ein (Abschnitt 3a). Für interne Erinnerungen nutzen wir den
            Automatisierungsdienst n8n. Er erhält nur eine Vorgangskennung, die Vorgangsnummer und den
            Terminbeginn, aber keine Namen, Kontaktdaten, Kennzeichen oder Fahrgestellnummern.
          </p>
          <p>
            Google Ads, gegebenenfalls Analytics und das Meta-Pixel werden erst nach Ihrer Einwilligung
            geladen.
            Nach bewusstem Klick werden außerdem Google Ireland Limited (Karten, interne Anmeldung)
            beziehungsweise Meta Platforms Ireland Limited (WhatsApp, Instagram) aufgerufen. Die
            jeweiligen Abläufe sind in den Abschnitten 5, 6, 6b und 8 beschrieben.
          </p>
        </section>

        <section>
          <h2>10. Speicherdauer</h2>
          <p>
            Personenbezogene Daten werden nur so lange gespeichert, wie sie zur Bearbeitung der
            Anfrage, zur Vertragsdurchführung oder zur Erfüllung gesetzlicher Aufbewahrungspflichten
            erforderlich sind. Anschließend werden sie gelöscht oder gesperrt, sofern keine
            vorrangigen gesetzlichen Gründe entgegenstehen.
          </p>
        </section>

        <section>
          <h2>11. Ihre Rechte</h2>
          <p>
            Sie haben im Rahmen der gesetzlichen Voraussetzungen das Recht auf Auskunft,
            Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und
            Widerspruch. Eine erteilte Einwilligung können Sie mit Wirkung für die Zukunft
            widerrufen. Außerdem besteht ein Beschwerderecht bei einer Datenschutz-Aufsichtsbehörde,
            insbesondere beim Landesbeauftragten für den Datenschutz und die Informationsfreiheit
            Baden-Württemberg (LfDI BW). Einer Verarbeitung auf Grundlage von Art. 6 Abs. 1 lit. f
            DSGVO können Sie aus Gründen widersprechen, die sich aus Ihrer besonderen Situation
            ergeben (Art. 21 DSGVO).
          </p>
          <p>
            Für Datenschutzanfragen genügt eine Nachricht an{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a>. Wie Sie eine Löschung anfragen
            können, beschreibt die <Link to="/datenloeschung">Anleitung zur Datenlöschung</Link>.
          </p>
        </section>

        <section>
          <h2>12. Sicherheit und Aktualisierung</h2>
          <p>
            Die Website wird verschlüsselt über HTTPS übertragen. Wir passen diese Hinweise an, wenn
            sich Funktionen, eingesetzte Dienste oder rechtliche Anforderungen ändern.
          </p>
        </section>

        <p>
          <CookieSettingsButton />
        </p>
        <p className="text-xs text-subtle">Stand: 25. Dezember 2026</p>
      </LegalDocument>
    </main>
  );
}
