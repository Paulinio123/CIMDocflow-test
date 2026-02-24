import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Printer, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

const UserGuide = () => {
  const navigate = useNavigate();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Print Header - only visible when printing */}
      <div className="print-only text-center mb-8 pt-8">
        <h1 className="text-4xl font-bold">Document Workflow Management Systeem</h1>
        <p className="text-xl text-muted-foreground mt-2">Gebruikershandleiding</p>
        <p className="text-sm text-muted-foreground mt-4">Versie 1.0 - {new Date().toLocaleDateString('nl-NL')}</p>
      </div>

      {/* Screen Header - hidden when printing */}
      <div className="no-print sticky top-0 z-50 bg-background border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate("/")}>
              <Home className="h-4 w-4 mr-2" />
              Terug naar Dashboard
            </Button>
            <h1 className="text-2xl font-bold">Gebruikershandleiding</h1>
          </div>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Exporteer naar PDF
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        
        {/* Table of Contents */}
        <Card className="mb-8 page-break-after">
          <CardHeader>
            <CardTitle>Inhoudsopgave</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2">
              <li><a href="#overzicht" className="text-primary hover:underline">Overzicht</a></li>
              <li><a href="#authenticatie" className="text-primary hover:underline">Authenticatie & Inloggen</a></li>
              <li><a href="#dashboard" className="text-primary hover:underline">Dashboard</a></li>
              <li><a href="#taken" className="text-primary hover:underline">Mijn Taken</a></li>
              <li><a href="#documenten" className="text-primary hover:underline">Documenten Uploaden</a></li>
              <li><a href="#workflows" className="text-primary hover:underline">Workflow Management</a></li>
              <li><a href="#admin" className="text-primary hover:underline">Administratie Functies</a></li>
              <li><a href="#analytics" className="text-primary hover:underline">Analytics & Rapportage</a></li>
              <li><a href="#rollen" className="text-primary hover:underline">Gebruikersrollen</a></li>
              <li><a href="#tips" className="text-primary hover:underline">Tips & Trucs</a></li>
            </ol>
          </CardContent>
        </Card>

        {/* Section 1: Overzicht */}
        <section id="overzicht" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">1. Overzicht</h2>
          <Card>
            <CardHeader>
              <CardTitle>Wat is Document Workflow Management?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Dit is een webapplicatie voor het geautomatiseerd beheren en goedkeuren van documenten 
                binnen uw organisatie. Het systeem helpt bij het stroomlijnen van goedkeuringsprocessen 
                voor facturen, offertes, contracten en andere bedrijfsdocumenten.
              </p>
              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Hoofdfuncties:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li>Automatische document routing op basis van regels</li>
                  <li>Multi-level goedkeuringsprocessen</li>
                  <li>Afdeling-gebaseerde taak toewijzing</li>
                  <li>Real-time status tracking</li>
                  <li>Audit trail en historie</li>
                  <li>E-mail notificaties</li>
                  <li>Analytics en rapportage</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 2: Authenticatie */}
        <section id="authenticatie" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">2. Authenticatie & Inloggen</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Inloggen</CardTitle>
              <CardDescription>Scherm: /auth</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Screenshot: Login Scherm</p>
                <div className="bg-white p-8 rounded border">
                  <p className="text-center text-muted-foreground">
                    [Hier ziet u het login formulier met velden voor E-mail en Wachtwoord]
                  </p>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Stappen om in te loggen:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar de applicatie URL</li>
                  <li>Voer uw e-mailadres in</li>
                  <li>Voer uw wachtwoord in</li>
                  <li>Klik op "Sign In"</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Nieuw Account Aanmaken</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Stappen voor registratie:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Klik op de "Sign Up" tab op het login scherm</li>
                  <li>Voer uw voornaam in</li>
                  <li>Voer uw achternaam in</li>
                  <li>Voer uw e-mailadres in</li>
                  <li>Kies een sterk wachtwoord (minimaal 6 tekens)</li>
                  <li>Klik op "Sign Up"</li>
                  <li>Controleer uw e-mail voor een verificatielink</li>
                  <li>Klik op de link in de e-mail om uw account te activeren</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Wachtwoord Vergeten</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Wachtwoord resetten:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Klik op "Forgot your password?" onder het login formulier</li>
                  <li>Voer uw e-mailadres in</li>
                  <li>Klik op "Send Reset Link"</li>
                  <li>Controleer uw e-mail inbox</li>
                  <li>Klik op de reset link in de e-mail</li>
                  <li>Voer uw nieuwe wachtwoord in</li>
                  <li>Bevestig uw nieuwe wachtwoord</li>
                  <li>Log in met uw nieuwe wachtwoord</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 3: Dashboard */}
        <section id="dashboard" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">3. Dashboard</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Dashboard Overzicht</CardTitle>
              <CardDescription>Scherm: / (hoofdpagina)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Screenshot: Dashboard</p>
                <div className="bg-white p-8 rounded border">
                  <p className="text-center text-muted-foreground">
                    [Hier ziet u het dashboard met statistieken, recente activiteiten en snelle acties]
                  </p>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Dashboard Elementen:</h4>
                <div className="space-y-3">
                  <div className="bg-muted p-3 rounded">
                    <strong>Statistieken Kaarten:</strong>
                    <ul className="list-disc list-inside mt-1">
                      <li><strong>Active Workflows:</strong> Aantal lopende workflows</li>
                      <li><strong>Pending Tasks:</strong> Taken die wachten op uw actie</li>
                      <li><strong>Completed Today:</strong> Vandaag afgeronde taken</li>
                      <li><strong>My Departments:</strong> Aantal afdelingen waar u lid van bent</li>
                    </ul>
                  </div>
                  
                  <div className="bg-muted p-3 rounded">
                    <strong>Recente Activiteiten:</strong>
                    <p className="mt-1">Tijdlijn met de laatste acties op documenten:</p>
                    <ul className="list-disc list-inside mt-1">
                      <li>✅ Goedgekeurde documenten</li>
                      <li>❌ Afgewezen documenten</li>
                      <li>💬 Adviesvragen</li>
                      <li>📄 Nieuwe documenten</li>
                    </ul>
                  </div>
                  
                  <div className="bg-muted p-3 rounded">
                    <strong>Snelle Acties:</strong>
                    <ul className="list-disc list-inside mt-1">
                      <li>Upload nieuw document</li>
                      <li>Bekijk mijn taken</li>
                      <li>Workflow management (alleen admin)</li>
                      <li>Gebruikersbeheer (alleen admin)</li>
                      <li>Analytics dashboard</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dashboard Tabs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="border-l-4 border-primary pl-3">
                  <strong>Dashboard Tab:</strong> Overzicht met statistieken en recente activiteiten
                </div>
                <div className="border-l-4 border-primary pl-3">
                  <strong>My Tasks Tab:</strong> Alle taken toegewezen aan u
                </div>
                <div className="border-l-4 border-primary pl-3">
                  <strong>Analytics Tab:</strong> Grafieken en statistieken over workflow performance
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 4: Mijn Taken */}
        <section id="taken" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">4. Mijn Taken</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Taken Overzicht</CardTitle>
              <CardDescription>Toegankelijk via Dashboard → My Tasks tab</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Screenshot: Taken Lijst</p>
                <div className="bg-white p-8 rounded border">
                  <p className="text-center text-muted-foreground">
                    [Hier ziet u een tabel met al uw toegewezen taken, inclusief documentnaam, status, workflow en datum]
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Taken Tabel Kolommen:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Document:</strong> Naam van het document</li>
                  <li><strong>Status:</strong> Huidige status (Pending, Approved, Declined, etc.)</li>
                  <li><strong>Workflow:</strong> Naam van de workflow</li>
                  <li><strong>Created:</strong> Aanmaakdatum van de taak</li>
                  <li><strong>Actions:</strong> Knop om taak te bekijken en acties uit te voeren</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Status Badges:</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-6 bg-yellow-500/20 text-yellow-700 rounded flex items-center justify-center text-sm">Pending</div>
                    <span>Wacht op uw actie</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-6 bg-green-500/20 text-green-700 rounded flex items-center justify-center text-sm">Approved</div>
                    <span>Door u goedgekeurd</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-6 bg-red-500/20 text-red-700 rounded flex items-center justify-center text-sm">Declined</div>
                    <span>Door u afgewezen</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-6 bg-blue-500/20 text-blue-700 rounded flex items-center justify-center text-sm">Advice</div>
                    <span>Advies gevraagd</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Taak Acties Uitvoeren</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Stappen om een taak te behandelen:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Klik op het "oog" icoon in de Actions kolom</li>
                  <li>Bekijk de document details (factuur, offerte, etc.)</li>
                  <li>Controleer de workflow geschiedenis</li>
                  <li>Bekijk eventuele opmerkingen van vorige gebruikers</li>
                  <li>Kies een actie:
                    <ul className="list-disc list-inside ml-6 mt-1">
                      <li><strong>✅ Approve:</strong> Document goedkeuren</li>
                      <li><strong>❌ Decline:</strong> Document afwijzen</li>
                      <li><strong>💬 Request Advice:</strong> Advies vragen aan expert</li>
                    </ul>
                  </li>
                  <li>Voeg optioneel opmerkingen toe</li>
                  <li>Klik op "Submit" om uw actie te bevestigen</li>
                </ol>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded">
                <strong className="text-yellow-800">⚠️ Let op:</strong>
                <p className="text-sm mt-1 text-yellow-700">
                  Als u advies vraagt, wordt het document doorgestuurd naar een expert. 
                  Na het advies komt het document terug naar de originele workflow stap.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 5: Documenten */}
        <section id="documenten" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">5. Documenten Uploaden</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Document Upload</CardTitle>
              <CardDescription>Scherm: /documents of via Dashboard → Quick Actions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Ondersteunde Bestandstypen:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>PDF:</strong> Visuele weergave van documenten</li>
                  <li><strong>XML:</strong> Gestructureerde data (PEPPOL, Legacy formaten)</li>
                  <li><strong>Gecombineerd:</strong> PDF + XML met dezelfde naam</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Upload Proces:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar het Documents scherm</li>
                  <li>Klik op "Upload Document" of sleep bestanden naar het upload gebied</li>
                  <li>Selecteer de workflow waarin het document moet worden verwerkt</li>
                  <li>Selecteer uw bestanden:
                    <ul className="list-disc list-inside ml-6">
                      <li>Eén PDF bestand</li>
                      <li>Optioneel: één XML bestand met dezelfde naam</li>
                    </ul>
                  </li>
                  <li>Klik op "Upload"</li>
                  <li>Wacht op bevestiging</li>
                </ol>
              </div>

              <div className="bg-muted p-4 rounded">
                <h4 className="font-semibold mb-2">Automatische Verwerking:</h4>
                <p className="mb-2">Na upload gebeurt het volgende automatisch:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Document wordt opgeslagen in de database</li>
                  <li>XML wordt geparsed en data wordt geëxtraheerd</li>
                  <li>Workflow instance wordt aangemaakt</li>
                  <li>Op basis van regels wordt bepaald naar welke stap het gaat</li>
                  <li>Taken worden aangemaakt voor relevante gebruikers/afdelingen</li>
                  <li>E-mail notificaties worden verstuurd</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Duplicaat Detectie</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-2">
                Het systeem controleert automatisch op duplicaten om te voorkomen dat hetzelfde 
                document meerdere keren wordt verwerkt:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Check op bestandsnaam</li>
                <li>Check op document ID in XML</li>
                <li>Check op combinatie van leverancier + factuurnummer + bedrag</li>
              </ul>
              <p className="mt-2 text-sm text-muted-foreground">
                Als een duplicaat wordt gedetecteerd, krijgt u een waarschuwing en wordt de upload geblokkeerd.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Section 6: Workflows */}
        <section id="workflows" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">6. Workflow Management</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Wat is een Workflow?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Een workflow is een gedefinieerd proces waarin een document verschillende stappen 
                doorloopt voordat het definitief wordt goedgekeurd of verwerkt.
              </p>
              
              <div className="bg-muted p-4 rounded">
                <h4 className="font-semibold mb-2">Workflow Componenten:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Stappen (Steps):</strong> Individuele fasen in het proces</li>
                  <li><strong>Regels (Rules):</strong> Condities voor automatische routing</li>
                  <li><strong>Afdelingen:</strong> Groepen gebruikers die taken uitvoeren</li>
                  <li><strong>Acties:</strong> Goedkeuren, Afwijzen, Advies Vragen</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Stap Types:</h4>
                <div className="space-y-2">
                  <div className="border-l-4 border-blue-500 pl-3">
                    <strong>Decision Step:</strong> Automatische routing op basis van XPath regels
                    <p className="text-sm text-muted-foreground">
                      Bijv: Als bedrag {">"} €5000 → ga naar Manager stap
                    </p>
                  </div>
                  <div className="border-l-4 border-green-500 pl-3">
                    <strong>Department Step:</strong> Taken worden toegewezen aan afdeling
                    <p className="text-sm text-muted-foreground">
                      Bijv: Administratie afdeling controleert factuur details
                    </p>
                  </div>
                  <div className="border-l-4 border-purple-500 pl-3">
                    <strong>Advice Step:</strong> Expert geeft advies, document gaat terug
                    <p className="text-sm text-muted-foreground">
                      Bijv: Juridisch adviseur controleert contract voorwaarden
                    </p>
                  </div>
                  <div className="border-l-4 border-gray-500 pl-3">
                    <strong>End Step:</strong> Workflow is voltooid
                    <p className="text-sm text-muted-foreground">
                      Document is definitief goedgekeurd of afgewezen
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow Routing Logica</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">XPath Regels:</h4>
                <p className="mb-2">
                  XPath expressies worden gebruikt om data uit XML documenten te halen en 
                  routing beslissingen te maken.
                </p>
                <div className="bg-muted p-3 rounded font-mono text-sm">
                  <p className="mb-1">Voorbeelden:</p>
                  <ul className="list-disc list-inside">
                    <li>//TotalAmount {">"} 5000</li>
                    <li>//SupplierCountry = 'NL'</li>
                    <li>//PaymentTerms contains 'urgent'</li>
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Routing Scenario's:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li><strong>Automatische Routing:</strong> Decision step evalueert regels en routeert automatisch</li>
                  <li><strong>Afdeling Assignment:</strong> Alle gebruikers in afdeling krijgen een taak</li>
                  <li><strong>Eerste Actie Wint:</strong> Wanneer één gebruiker actie neemt, vervallen andere taken</li>
                  <li><strong>Fallback Step:</strong> Als geen regel matcht, gaat document naar fallback stap</li>
                  <li><strong>Advies Loop:</strong> Na advies gaat document terug naar originele stap</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 7: Admin */}
        <section id="admin" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">7. Administratie Functies</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Workflow Designer</CardTitle>
              <CardDescription>Scherm: /workflows (alleen voor admins)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Screenshot: Workflow Designer</p>
                <div className="bg-white p-8 rounded border">
                  <p className="text-center text-muted-foreground">
                    [Hier ziet u de visual workflow designer met drag-and-drop functionaliteit]
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Workflow Aanmaken:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar Workflows scherm</li>
                  <li>Klik op "Create New Workflow"</li>
                  <li>Geef de workflow een naam en beschrijving</li>
                  <li>Voeg stappen toe met de "Add Step" knop</li>
                  <li>Configureer elke stap:
                    <ul className="list-disc list-inside ml-6">
                      <li>Kies stap type (Decision/Department/Advice/End)</li>
                      <li>Wijs afdeling toe (bij Department steps)</li>
                      <li>Definieer routing regels (bij Decision steps)</li>
                      <li>Stel volgorde in</li>
                    </ul>
                  </li>
                  <li>Verbind stappen met regels</li>
                  <li>Stel een fallback step in</li>
                  <li>Activeer de workflow</li>
                  <li>Klik op "Save Workflow"</li>
                </ol>
              </div>

              <div className="bg-blue-50 border border-blue-200 p-4 rounded">
                <strong className="text-blue-800">💡 Tip:</strong>
                <p className="text-sm mt-1 text-blue-700">
                  Test uw workflow eerst met test documenten voordat u deze actief maakt 
                  voor productie gebruik.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Afdelingen Beheren</CardTitle>
              <CardDescription>Scherm: /user-management</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Afdeling Aanmaken:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar User Management</li>
                  <li>Klik op "Departments" tab</li>
                  <li>Klik op "Create Department"</li>
                  <li>Voer afdeling naam in (bijv: "Administratie", "Finance", "Legal")</li>
                  <li>Voeg optioneel een beschrijving toe</li>
                  <li>Klik op "Save"</li>
                </ol>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Gebruikers Toewijzen aan Afdeling:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Selecteer de afdeling in de lijst</li>
                  <li>Klik op "Manage Members"</li>
                  <li>Selecteer gebruikers uit de lijst</li>
                  <li>Klik op "Add to Department"</li>
                  <li>Gebruikers ontvangen nu taken voor deze afdeling</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Gebruikersbeheer</CardTitle>
              <CardDescription>Scherm: /users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Gebruiker Rol Toewijzen:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar Users scherm</li>
                  <li>Zoek de gebruiker in de lijst</li>
                  <li>Klik op "Edit" of "Manage Roles"</li>
                  <li>Selecteer de gewenste rol:
                    <ul className="list-disc list-inside ml-6">
                      <li><strong>Admin:</strong> Volledige toegang</li>
                      <li><strong>Manager:</strong> Afdeling management + eigen taken</li>
                      <li><strong>User:</strong> Alleen eigen taken</li>
                    </ul>
                  </li>
                  <li>Klik op "Save"</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow Monitoring</CardTitle>
              <CardDescription>Scherm: /admin-workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Alle Documenten Inzien:</h4>
                <p className="mb-2">
                  Als admin kunt u alle documenten in het systeem bekijken, ongeacht of 
                  deze aan u zijn toegewezen.
                </p>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Ga naar Admin Workflow Management</li>
                  <li>Selecteer een workflow uit de dropdown</li>
                  <li>Bekijk alle documenten in die workflow</li>
                  <li>Filter op status, datum, of zoek op document details</li>
                  <li>Klik op een document om details te bekijken</li>
                  <li>Als admin kunt u documenten handmatig routeren naar andere afdelingen</li>
                </ol>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded">
                <strong className="text-yellow-800">⚠️ Let op:</strong>
                <p className="text-sm mt-1 text-yellow-700">
                  Als admin kunt u documenten bekijken en routeren, maar u kunt ze niet 
                  goedkeuren of afwijzen. Alleen toegewezen gebruikers kunnen acties uitvoeren.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 8: Analytics */}
        <section id="analytics" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">8. Analytics & Rapportage</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Analytics Dashboard</CardTitle>
              <CardDescription>Toegankelijk via Dashboard → Analytics tab</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Screenshot: Analytics Dashboard</p>
                <div className="bg-white p-8 rounded border">
                  <p className="text-center text-muted-foreground">
                    [Hier ziet u grafieken met workflow statistieken en trends]
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Beschikbare Grafieken:</h4>
                <div className="space-y-3">
                  <div className="bg-muted p-3 rounded">
                    <strong>Workflow Status (Taart Diagram):</strong>
                    <p className="text-sm mt-1">Verdeling van actieve, voltooide en afgewezen workflows</p>
                  </div>
                  <div className="bg-muted p-3 rounded">
                    <strong>Trends Over Tijd (Lijn Grafiek):</strong>
                    <p className="text-sm mt-1">Aantal goedgekeurde en afgewezen documenten per dag/week/maand</p>
                  </div>
                  <div className="bg-muted p-3 rounded">
                    <strong>Departement Performance (Staaf Grafiek):</strong>
                    <p className="text-sm mt-1">Welke afdeling behandelt de meeste documenten</p>
                  </div>
                  <div className="bg-muted p-3 rounded">
                    <strong>Gemiddelde Doorlooptijd:</strong>
                    <p className="text-sm mt-1">Hoe lang duurt het gemiddeld om een document te verwerken</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Key Performance Indicators:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Approval Rate:</strong> Percentage goedgekeurde documenten</li>
                  <li><strong>Average Processing Time:</strong> Gemiddelde tijd van start tot einde</li>
                  <li><strong>Bottlenecks:</strong> Stappen waar documenten lang blijven hangen</li>
                  <li><strong>User Activity:</strong> Wie verwerkt de meeste taken</li>
                  <li><strong>Peak Hours:</strong> Wanneer is het systeem het drukst</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rapporten Exporteren</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-2">
                U kunt analytische data exporteren voor verdere analyse:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Klik op "Export" knop op het analytics dashboard</li>
                <li>Kies formaat: CSV, Excel, of PDF</li>
                <li>Selecteer datumbereik</li>
                <li>Selecteer workflows om in te sluiten</li>
                <li>Download het rapport</li>
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Section 9: Rollen */}
        <section id="rollen" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">9. Gebruikersrollen</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Admin Rol</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p><strong>Rechten:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>✅ Workflows aanmaken, bewerken en verwijderen</li>
                  <li>✅ Afdelingen beheren</li>
                  <li>✅ Gebruikers beheren en rollen toewijzen</li>
                  <li>✅ Alle documenten in systeem inzien</li>
                  <li>✅ Documenten handmatig routeren</li>
                  <li>✅ Analytics en rapporten genereren</li>
                  <li>✅ Systeem instellingen aanpassen</li>
                  <li>✅ Eigen taken uitvoeren</li>
                </ul>
                <p className="mt-2 text-sm text-muted-foreground">
                  <strong>Beperking:</strong> Admins kunnen documenten niet goedkeuren/afwijzen 
                  tenzij de taak expliciet aan hen is toegewezen.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Manager Rol</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p><strong>Rechten:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>✅ Eigen taken uitvoeren</li>
                  <li>✅ Taken van eigen afdeling inzien</li>
                  <li>✅ Afdeling statistieken bekijken</li>
                  <li>✅ Rapporten genereren voor eigen afdeling</li>
                  <li>✅ Documenten in eigen afdeling monitoren</li>
                </ul>
                <p className="mt-2 text-sm text-muted-foreground">
                  <strong>Beperking:</strong> Managers kunnen geen workflows aanmaken of 
                  gebruikers beheren.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>User Rol</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p><strong>Rechten:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>✅ Eigen taken uitvoeren (goedkeuren, afwijzen, advies vragen)</li>
                  <li>✅ Documenten uploaden</li>
                  <li>✅ Eigen taken en geschiedenis bekijken</li>
                  <li>✅ Opmerkingen toevoegen aan documenten</li>
                  <li>✅ Notificaties ontvangen voor nieuwe taken</li>
                </ul>
                <p className="mt-2 text-sm text-muted-foreground">
                  <strong>Beperking:</strong> Users kunnen alleen hun eigen toegewezen taken 
                  bekijken en uitvoeren.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 10: Tips */}
        <section id="tips" className="mb-12 page-break-before">
          <h2 className="text-3xl font-bold mb-4">10. Tips & Trucs</h2>
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Efficiënt Werken</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="border-l-4 border-primary pl-3">
                <strong>Gebruik Filters:</strong>
                <p className="text-sm mt-1">
                  In de takenlijst kunt u filteren op status, datum, workflow en afdeling 
                  om snel de juiste documenten te vinden.
                </p>
              </div>
              
              <div className="border-l-4 border-primary pl-3">
                <strong>Zoekfunctie:</strong>
                <p className="text-sm mt-1">
                  Gebruik de zoekbalk om te zoeken op documentnummer, leverancier naam, 
                  factuurnummer of bedrag.
                </p>
              </div>
              
              <div className="border-l-4 border-primary pl-3">
                <strong>Sneltoetsen:</strong>
                <p className="text-sm mt-1">
                  Gebruik de "Quick Actions" kaarten op het dashboard voor directe toegang 
                  tot veelgebruikte functies.
                </p>
              </div>
              
              <div className="border-l-4 border-primary pl-3">
                <strong>E-mail Notificaties:</strong>
                <p className="text-sm mt-1">
                  U ontvangt automatisch e-mails wanneer nieuwe taken worden toegewezen. 
                  Klik op de link in de e-mail om direct naar de taak te gaan.
                </p>
              </div>
              
              <div className="border-l-4 border-primary pl-3">
                <strong>Opmerkingen:</strong>
                <p className="text-sm mt-1">
                  Voeg altijd duidelijke opmerkingen toe wanneer u documenten afwijst of 
                  advies vraagt. Dit helpt de volgende persoon om het document beter te begrijpen.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Mobiel Gebruik</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-2">
                De applicatie is responsive en werkt op tablets en smartphones:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Gebruik een moderne browser (Chrome, Safari, Firefox)</li>
                <li>Landschap mode werkt beter voor tabellen en grafieken</li>
                <li>Touch gestures worden ondersteund</li>
                <li>Notificaties werken ook op mobiel</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Dark Mode</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                Het systeem ondersteunt automatisch lichte en donkere modus op basis van uw 
                systeem instellingen. U kunt dit ook handmatig aanpassen in uw profiel instellingen.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hulp Nodig?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p>Als u problemen ondervindt of vragen heeft:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Neem contact op met uw systeem administrator</li>
                <li>Check de FAQ sectie in de applicatie</li>
                <li>Kijk in de workflow geschiedenis voor eerdere opmerkingen</li>
                <li>Vraag advies aan een collega of expert via de advies functie</li>
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Footer */}
        <footer className="text-center text-muted-foreground text-sm mt-12 pt-8 border-t">
          <p>Document Workflow Management Systeem - Gebruikershandleiding</p>
          <p className="mt-1">Versie 1.0 - {new Date().toLocaleDateString('nl-NL')}</p>
          <p className="mt-4">Voor technische ondersteuning, neem contact op met uw systeem administrator</p>
        </footer>

      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          
          .print-only {
            display: block !important;
          }
          
          .page-break-before {
            page-break-before: always;
          }
          
          .page-break-after {
            page-break-after: always;
          }
          
          body {
            font-size: 12pt;
            line-height: 1.5;
          }
          
          h2 {
            page-break-after: avoid;
          }
          
          a {
            text-decoration: none;
            color: inherit;
          }
        }
        
        @media screen {
          .print-only {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

export default UserGuide;
