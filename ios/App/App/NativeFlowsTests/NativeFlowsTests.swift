import XCTest

final class NativeFlowsTests: XCTestCase {
    private var app: XCUIApplication!
    private var email = ""
    private var password = ""

    override func setUpWithError() throws {
        continueAfterFailure = false
        let env = ProcessInfo.processInfo.environment
        email = env["CLUBE_QA_EMAIL"] ?? ""
        password = env["CLUBE_QA_PASSWORD"] ?? ""
        guard env["CLUBE_QA_LOCAL"] == "1", email.hasSuffix("@example.test"), password.hasPrefix("TesteLocal-") else {
            throw XCTSkip("Exige credenciais sintéticas locais.")
        }
        app = XCUIApplication(bundleIdentifier: "br.com.clubedolivro.preview")
        app.launch()
    }

    override func tearDownWithError() throws {
        if let app = app {
            let screenshot = XCTAttachment(screenshot: app.screenshot())
            screenshot.name = "Estado final"
            screenshot.lifetime = .keepAlways
            add(screenshot)
            if testRun?.hasSucceeded == false {
                let tree = XCTAttachment(string: app.debugDescription)
                tree.name = "Árvore de interface"
                tree.lifetime = .keepAlways
                add(tree)
            }
        }
    }

    private func capture(_ name: String) {
        let image = XCTAttachment(screenshot: app.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }

    private func tap(_ element: XCUIElement, timeout: TimeInterval = 15) {
        XCTAssertTrue(element.waitForExistence(timeout: timeout), "Elemento ausente: " + element.description)
        for _ in 0..<8 {
            let isTab = ["Início","Explorar","Biblioteca","Comunidade","Perfil"].contains(element.label)
            let nav = link("Perfil")
            let isWebControl = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", element.label)).count > 0
            let coveredByTabBar = isWebControl && !isTab && nav.exists && nav.isHittable && element.frame.midY > app.frame.maxY - 120
            if element.isHittable && !coveredByTabBar { break }
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.94, dy: 0.70)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.94, dy: 0.30)))
        }
        element.tap()
    }

    private func link(_ label: String) -> XCUIElement {
        return app.links.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
    }

    private func enterIfNeeded() {
        let ready = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            self.link("Perfil").exists || self.app.buttons["Entrar"].exists || self.app.staticTexts["Conclua seu cadastro"].exists
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: 30), .completed)
        if app.buttons["Entrar"].exists {
            let fields = app.webViews.textFields
            let emailField = fields.firstMatch
            tap(emailField)
            emailField.typeText(email)
            let secret = app.secureTextFields.firstMatch
            tap(secret)
            secret.typeText(password)
            tap(app.buttons["Entrar"])
            let signed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
                self.link("Perfil").exists || self.app.staticTexts["Conclua seu cadastro"].exists
            }, object: nil)
            XCTAssertEqual(XCTWaiter.wait(for: [signed], timeout: 30), .completed)
        }
        if app.staticTexts["Conclua seu cadastro"].exists {
            tap(app.buttons["Termos de Serviço"].firstMatch)
            XCTAssertTrue(app.staticTexts["Convivência e moderação"].waitForExistence(timeout: 5))
            capture("Termos no painel nativo")
            tap(app.buttons["Fechar termos de serviço"])
            // This receipt belongs solely to the disposable local test identity.
            tap(app.staticTexts["Aceito os Termos de Serviço e declaro que li a Política de Privacidade."])
            tap(app.buttons["Confirmar e continuar"])
        }
        XCTAssertTrue(link("Perfil").waitForExistence(timeout: 20))
        XCTAssertEqual(app.links.matching(NSPredicate(format: "label == 'Início'")).count, 1, "A cena deve manter uma única instância do app")
    }

    func testAppearanceAndRotation() {
        enterIfNeeded()
        capture("Início com tamanho do sistema")
        tap(link("Perfil"))
        let name = app.staticTexts["Leitora de Auditoria"].firstMatch
        XCTAssertTrue(name.waitForExistence(timeout: 15))
        XCTAssertGreaterThanOrEqual(name.frame.minX, 0)
        XCTAssertLessThanOrEqual(name.frame.maxX, app.frame.maxX)
        capture("Perfil com tamanho do sistema")
        let metrics = XCTAttachment(string: "Altura do nome: \(name.frame.height)")
        metrics.name = "Métrica Dynamic Type"
        metrics.lifetime = .keepAlways
        add(metrics)
        for label in ["Início","Explorar","Biblioteca","Comunidade","Perfil"] {
            let item = link(label)
            XCTAssertTrue(item.isHittable)
            XCTAssertLessThanOrEqual(item.frame.maxX, app.frame.maxX)
            XCTAssertLessThan(item.frame.maxY, app.frame.maxY - 16)
        }
        XCUIDevice.shared.orientation = .landscapeLeft
        capture("Perfil na horizontal")
        XCUIDevice.shared.orientation = .portrait
    }

    func testAvatarPicker() {
        enterIfNeeded()
        tap(link("Perfil"))
        tap(link("Configurações"))
        tap(link("Conta e dados"))
        let add = control("Adicionar foto do perfil")
        tap(add.exists ? add : control("Trocar foto do perfil"))
        let library = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Fototeca' OR label BEGINSWITH 'Photo Library'")).firstMatch
        tap(library)
        capture("Seletor de fotos do sistema")
        tap(app.images.matching(identifier: "PXGGridLayout-Info").firstMatch)
        let confirm = app.buttons.matching(NSPredicate(format: "label == 'Adicionar' OR label == 'Add' OR label == 'OK'")).firstMatch
        if confirm.waitForExistence(timeout: 2) { tap(confirm) }
        tap(app.buttons["Salvar foto"].firstMatch)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Foto atualizada.'")).firstMatch.waitForExistence(timeout: 20))
        capture("Foto enviada pelo seletor nativo")
    }

    func testExternalBrowser() throws {
        // iOS 27 simulator exposes the remote Safari close button but XCTest does
        // not dispatch its delegate callback. Keep the assertion for explicit
        // runs; the default suite requires a separately recorded manual check.
        guard ProcessInfo.processInfo.environment["CLUBE_QA_BROWSER_AUTOMATION"] == "1" else {
            throw XCTSkip("Retorno do Browser validado manualmente; fechar Safari remoto via XCTest exige ensaio separado.")
        }
        enterIfNeeded()
        tap(link("Biblioteca"))
        tap(link("Integrações"))
        tap(app.buttons["Enviar ao Kindle"])
        tap(link("Abrir Send to Kindle"))
        XCTAssertEqual(app.state, .runningForeground)
        let loaded = app.otherElements.matching(NSPredicate(format: "identifier BEGINSWITH 'BrowserView?IsPageLoaded=true'")).firstMatch
        XCTAssertTrue(loaded.waitForExistence(timeout: 30))
        let done = app.buttons["Fechar"]
        tap(done)
        XCTAssertTrue(app.buttons["Fechar enviar ao kindle"].waitForExistence(timeout: 10))
        capture("Retorno do navegador interno")
        tap(app.buttons["Fechar enviar ao kindle"])
    }

    func testLocalAccountWorkflow() throws {
        enterIfNeeded()
        capture("Início autenticado")

        // Session restoration uses the persisted native Firebase identity.
        app.terminate()
        app.launch()
        XCTAssertTrue(link("Perfil").waitForExistence(timeout: 20))
        XCTAssertFalse(app.buttons["Entrar"].exists)
        capture("Sessão após reabrir")

        tap(link("Perfil"))
        XCTAssertTrue(app.staticTexts["Leitora de Auditoria"].waitForExistence(timeout: 15))
        tap(link("Configurações"))
        tap(link("Notificações"))
        XCTAssertFalse(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Safari' OR label CONTAINS 'Tela de Início'")).firstMatch.exists)
        XCTAssertFalse(app.staticTexts["Notificações neste aparelho"].exists)
        capture("Notificações internas")
        tap(app.buttons["Voltar"])
        XCTAssertTrue(app.staticTexts["Configurações"].waitForExistence(timeout: 5))
        tap(link("Conta e dados"))
        tap(app.buttons["Exportar backup"])

        let activity = app.otherElements["ActivityListView"].firstMatch
        XCTAssertTrue(activity.waitForExistence(timeout: 15))
        capture("Compartilhamento do backup")
        let saveFiles = app.cells.matching(NSPredicate(format: "label == 'Salvar em Arquivos' OR label == 'Save to Files'")).firstMatch
        tap(saveFiles)
        capture("Salvar backup em Arquivos")
        let save = app.buttons.matching(NSPredicate(format: "label == 'Salvar' OR label == 'Save'")).firstMatch
        tap(save)
        XCTAssertFalse(activity.waitForExistence(timeout: 3))
        capture("Backup salvo")

        tap(link("Biblioteca"))
        let want = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Quero ler'")).firstMatch
        if !link("Abrir EPUB de Auditoria").waitForExistence(timeout: 5) && want.exists { tap(want) }
        tap(link("Abrir EPUB de Auditoria"))
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Capítulo ' AND label CONTAINS ', página '")).firstMatch.waitForExistence(timeout: 30))
        revealReader()
        tap(control("Ferramentas de leitura"))
        tap(control("Sumário"))
        tap(app.buttons["Capítulo 1"])
        if app.buttons["Fechar ferramentas de leitura"].exists { tap(app.buttons["Fechar ferramentas de leitura"]) }
        revealReader()
        let pageStatus = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Página ' AND label CONTAINS ' de '")).firstMatch
        XCTAssertTrue(pageStatus.waitForExistence(timeout: 30))
        for _ in 0..<15 { app.webViews.firstMatch.swipeLeft(velocity: .fast) }
        revealReader()
        XCTAssertTrue(pageStatus.waitForExistence(timeout: 5))
        let position = pageStatus.label
        XCTAssertFalse(position.hasPrefix("Página 1 de "))
        XCTAssertLessThan(pageStatus.frame.maxY, app.frame.maxY - 16)
        capture("EPUB após quinze páginas")
        tap(link("Voltar à biblioteca"))
        tap(link("Abrir EPUB de Auditoria"))
        revealReader()
        XCTAssertTrue(pageStatus.waitForExistence(timeout: 20))
        XCTAssertEqual(pageStatus.label.components(separatedBy: " de ").first, position.components(separatedBy: " de ").first)
        capture("Retomada após quinze páginas")
        revealReader()
        tap(control("Ferramentas de leitura"))
        tap(control("Marcadores"))
        tap(app.buttons["Próximo capítulo"])
        tap(app.buttons["Fechar ferramentas de leitura"])
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Capítulo 2, página'")).firstMatch.waitForExistence(timeout: 5))
        revealReader()
        tap(control("Ferramentas de leitura"))
        tap(control("Marcadores"))
        tap(app.buttons["Capítulo anterior"])
        tap(app.buttons["Fechar ferramentas de leitura"])
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Capítulo 1, página'")).firstMatch.waitForExistence(timeout: 5))
        revealReader()
        XCTAssertTrue(pageStatus.waitForExistence(timeout: 5))
        let returnPosition = pageStatus.label
        tap(link("Voltar à biblioteca"))
        tap(link("Abrir EPUB de Auditoria"))
        revealReader()
        XCTAssertTrue(pageStatus.waitForExistence(timeout: 20))
        XCTAssertEqual(pageStatus.label.components(separatedBy: " de ").first, returnPosition.components(separatedBy: " de ").first)
        capture("EPUB retomado")
        revealReader()
        tap(link("Voltar à biblioteca"))
        tap(link("Abrir Texto de Auditoria"))
        XCTAssertTrue(control("Páginas do livro").waitForExistence(timeout: 20) || control("Texto do livro").waitForExistence(timeout: 3))
        app.webViews.firstMatch.swipeLeft(velocity: .fast)
        capture("Leitor em texto")
        revealReader()
        tap(control("Ferramentas de leitura"))
        tap(control("Aparência"))
        let scroll = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Rolagem'")).firstMatch
        tap(scroll)
        tap(app.buttons["Fechar ferramentas de leitura"])
        app.webViews.firstMatch.swipeUp()
        capture("Texto em rolagem")
        revealReader()
        tap(link("Voltar à biblioteca"))

    }

    func testModerationAndDeletion() {
        enterIfNeeded()
        tap(link("Comunidade"))
        let post = app.staticTexts["Publicação de auditoria nativa"]
        XCTAssertTrue(post.waitForExistence(timeout: 20))
        tap(control("Opções da publicação"))
        capture("Menu com denúncia e bloqueio")
        tap(app.buttons["Denunciar"].firstMatch)
        let reason = app.textViews["Motivo da denúncia"]
        tap(reason)
        reason.typeText("Registro sintético para auditoria nativa")
        tap(app.buttons["Enviar denúncia"])
        XCTAssertTrue(app.staticTexts["Denúncia enviada para análise."].waitForExistence(timeout: 15))
        tap(app.buttons["Bloquear pessoa"].firstMatch)
        tap(app.buttons["Confirmar bloqueio"])
        let absent = expectation(for: NSPredicate(format: "exists == false"), evaluatedWith: post)
        wait(for: [absent], timeout: 15)
        capture("Publicação bloqueada")

        tap(link("Perfil"))
        tap(link("Configurações"))
        tap(link("Conta e dados"))
        let confirmation = app.textFields["Digite EXCLUIR para confirmar"]
        tap(confirmation)
        confirmation.typeText("EXCLUIR")
        let secret = app.secureTextFields.firstMatch
        tap(secret)
        secret.typeText(password)
        capture("Confirmação de exclusão")
        tap(app.buttons["Excluir minha conta"])
        XCTAssertTrue(app.buttons["Entrar"].waitForExistence(timeout: 30))
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Sua conta foi excluída'")).firstMatch.waitForExistence(timeout: 15))
        capture("Conta excluída no app")
        let emailField = app.webViews.textFields.firstMatch
        tap(emailField)
        emailField.typeText(email)
        tap(app.secureTextFields.firstMatch)
        app.secureTextFields.firstMatch.typeText(password)
        // The deletion notice makes this form taller; dismiss the keyboard so
        // its accessory bar cannot intercept the following submit button tap.
        let dismissKeyboard = app.buttons["OK"]
        if app.keyboards.firstMatch.exists && dismissKeyboard.exists { dismissKeyboard.tap() }
        tap(app.buttons["Entrar"])
        XCTAssertTrue(app.staticTexts["E-mail ou senha incorretos."].waitForExistence(timeout: 15))
        capture("Login recusado após exclusão")
    }

    func testRegistrationDocumentsAndRecovery() {
        XCTAssertTrue(app.buttons["Entrar"].waitForExistence(timeout: 20))
        XCTAssertFalse(app.buttons["Continuar com Google"].exists)
        tap(app.buttons["Criar uma conta"])
        let name = app.textFields["Seu nome"]
        tap(name)
        name.typeText("Leitora de Teste")
        let emailField = app.textFields["E-mail"]
        tap(emailField)
        let previousEmail = emailField.value as? String ?? ""
        if previousEmail != "E-mail" { emailField.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: previousEmail.count)) }
        emailField.typeText(email)
        tap(app.buttons["Termos de Serviço"].firstMatch)
        XCTAssertTrue(app.staticTexts["Convivência e moderação"].waitForExistence(timeout: 5))
        capture("Termos durante cadastro")
        tap(app.buttons["Fechar termos de serviço"])
        XCTAssertEqual(name.value as? String,"Leitora de Teste")
        XCTAssertEqual(emailField.value as? String,email)
        tap(app.buttons["Política de Privacidade"].firstMatch)
        XCTAssertTrue(app.staticTexts["Dados e finalidades"].waitForExistence(timeout: 5))
        tap(app.buttons["Fechar política de privacidade"])
        tap(app.buttons["Já tenho uma conta"])
        tap(app.buttons["Esqueci minha senha"])
        tap(app.buttons["Enviar instruções"])
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Se houver uma conta'")).firstMatch.waitForExistence(timeout: 15))
        capture("Recuperação sem revelar existência da conta")
        tap(app.buttons["Voltar para entrar"])
    }

    private func control(_ label: String) -> XCUIElement {
        return app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@",label,label + ", ")).firstMatch
    }

    private func revealReader() {
        if !control("Ferramentas de leitura").isHittable {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }
    }
}
