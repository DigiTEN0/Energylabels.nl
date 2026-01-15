# Energielabel Workflow Webapp (MVP)

Deze webapplicatie ondersteunt het volledige proces van een energielabelbedrijf:
**aanvraag → account → inspectie → rapportage → certificering**.

## Onderdelen

- **Publieke aanvraagpagina**: aanvraagformulier + verplichte account-aanmaak (in een modal)
- **Klantportaal**: dossiers bekijken, status volgen, documenten downloaden, geldigheidsdatum energielabel zien
- **Intern CRM**: dossiers beheren, inspecties plannen, documenten uploaden, status beheren, certificeren

## Rollen en toegang

De applicatie gebruikt vaste rollen:

- **Admin**: volledig beheer + medewerkers goedkeuren + admin dashboard statistieken
- **Support / Backoffice**: dossiers beheren, inspecties plannen/wijzigen, documenten uploaden, certificeren
- **Inspecteur**: ziet alleen toegewezen dossiers, ziet eigen inspecties, kan status doorzetten (alleen stap-voor-stap)
- **Klant**: ziet alleen eigen dossiers

### Medewerkers goedkeuren
Medewerkersrollen werken met een status:
- `pending` (wacht op goedkeuring)
- `active` (toegang tot CRM)

In deze MVP worden medewerkersaccounts als “medewerker” behandeld zodra hun profiel die rol en status heeft. De goedkeuring gebeurt via het admin-overzicht.

## Dossierstatus (vaste flow)
Elke aanvraag is één dossier met deze statusflow:

1. Nieuwe aanvraag
2. In behandeling
3. Inspectie gepland
4. Inspectie uitgevoerd
5. Rapportage afgerond
6. Energielabel gecertificeerd

- **Klant** ziet de status en downloadbare documenten.
- **Medewerkers** zien de volledige status en historie.

## Inspectieplanning
Een inspectie bevat o.a. datum/tijd, adres en toegewezen inspecteur.
Herplannen vereist een reden wanneer de afspraak wordt gewijzigd.

## Documenten, notities en versiebeheer
Per dossier:
- interne en klantzichtbare notities
- klant- en interne documenten
- versiebeheer per documenttype (automatisch per upload)

Documenten worden beschikbaar gesteld via veilige downloadlinks.

## Certificering
Bij certificering worden vastgelegd:
- certificatiedatum
- vervaldatum (+10 jaar)

De klant ziet de geldigheid en kan het energielabel (PDF) downloaden zodra het is opgeleverd.

## Admin account (belangrijk)

**Vereiste login voor admin:**
- Email: `admin@gmail.com`
- Wachtwoord: `admin123`

De app herkent **admin** op basis van het e-mailadres `admin@gmail.com`.

Belangrijk:
- Het admin account moet als gebruiker bestaan in de ingebouwde gebruikersbeheeromgeving.
- Er is geen UI om gebruikers te verwijderen; daarmee kan de admin ook niet via de app verwijderd worden.

## Build
- Install: `npm install`
- Build: `npm run build`

(Backend wordt automatisch gedeployed via het platform.)
