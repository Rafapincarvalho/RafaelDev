// Excertos de código mostrados na secção "Código".
// Cada excerto é copiado do projeto real; "…" marca linhas omitidas.
// Para acrescentar um: junta um objeto a esta lista (o separador e o painel são criados em app.js).
// `repo` só existe nos projetos com repositório público.

window.CODE_SAMPLES = [
  {
    id: 'validate',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/finance/panel_views.py',
    tech: 'Python · Django',
    pt: {
      title: 'Validar um movimento financeiro',
      problem: 'Numa organização, quem regista uma despesa não deve poder aprová-la sozinho. E tem de ficar escrito quem decidiu o quê.',
      points: [
        'A permissão é verificada no servidor, antes de a função correr. Esconder o botão não chega.',
        'Segregação de funções: se o movimento foi registado por ti, é recusado.',
        'Um movimento já analisado não volta a ser decidido, e cada decisão fica no registo de auditoria.'
      ]
    },
    en: {
      title: 'Validating a financial transaction',
      problem: 'In an organisation, whoever records an expense should not be able to approve it alone. And there must be a record of who decided what.',
      points: [
        'The permission is checked on the server before the function runs. Hiding the button is not enough.',
        'Segregation of duties: if you recorded the transaction, your approval is refused.',
        'A reviewed transaction cannot be decided again, and every decision goes to the audit log.'
      ]
    },
    code: String.raw`@login_required
@permission_required("finance.validate_transaction", raise_exception=True)
@require_POST
def transaction_validate(request, pk):
    tx = get_object_or_404(Transaction, pk=pk)
    decision = request.POST.get("decision")
    # Segregação de funções: quem regista não valida o próprio movimento.
    if tx.created_by_id == request.user.pk:
        messages.error(request, "Não pode validar um movimento registado por si. Peça a outro membro com permissão de validação.")
    elif tx.status != "pending":
        messages.error(request, "Este movimento já foi analisado.")
    elif decision in ("validated", "rejected"):
        tx.status = decision
        tx.validated_by, tx.validated_at = request.user, timezone.now()
        tx.validation_note = request.POST.get("note", "")[:250]
        tx.save()
        audit.log(request, "approve" if decision == "validated" else "reject", tx, tx.validation_note)
        messages.success(request, "Movimento validado." if decision == "validated" else "Movimento rejeitado.")
    return redirect(tx.period)`
  },
  {
    id: 'test',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/finance/tests.py',
    tech: 'Python · Testes',
    pt: {
      title: 'O teste que protege essa regra',
      problem: 'Uma regra de negócio só é segura se alguém for avisado quando ela deixa de funcionar.',
      points: [
        'Tenta validar com a pessoa que registou: tem de continuar pendente.',
        'Tenta com outra pessoa autorizada: tem de ficar validado, com o nome certo.',
        'É um dos 163 testes automáticos da plataforma.'
      ]
    },
    en: {
      title: 'The test that protects that rule',
      problem: 'A business rule is only safe if someone is warned when it stops working.',
      points: [
        'Tries to validate as the person who recorded it: it must stay pending.',
        'Tries as another authorised person: it must be validated, under the right name.',
        'It is one of the platform’s 163 automated tests.'
      ]
    },
    code: String.raw`def test_cannot_validate_own_transaction(self):
    t = self.tx(self.inc, "50", status="pending", by=self.u_dir)
    self.login(self.u_dir)
    self.client.post(reverse("panel:transaction_validate", args=[t.pk]), {"decision": "validated"})
    t.refresh_from_db()
    self.assertEqual(t.status, "pending")
    self.login(self.u_dir2)
    self.client.post(reverse("panel:transaction_validate", args=[t.pk]), {"decision": "validated"})
    t.refresh_from_db()
    self.assertEqual(t.status, "validated")
    self.assertEqual(t.validated_by, self.u_dir2)`
  },
  {
    id: 'budget',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/finance/models.py',
    tech: 'Python · Django ORM',
    pt: {
      title: 'Orçamento: previsto contra executado',
      problem: 'Mostrar quanto já se gastou em cada rubrica, sem erros de cêntimos e sem fazer uma consulta por linha.',
      points: [
        'A soma é feita pela base de dados numa única consulta, em vez de uma por rubrica.',
        'Só contam os movimentos validados. Os pendentes não alteram os totais.',
        'Os valores usam Decimal, não float: com dinheiro, os arredondamentos contam.'
      ]
    },
    en: {
      title: 'Budget: planned versus actual',
      problem: 'Show how much has been spent on each budget line, with no cent errors and without one query per row.',
      points: [
        'The database does the sum in a single query instead of one per budget line.',
        'Only validated transactions count. Pending ones do not change the totals.',
        'Amounts use Decimal, not float: with money, rounding matters.'
      ]
    },
    code: String.raw`def lines_with_execution(self):
    rows = []
    for line in self.lines.annotate(
        executed=Sum("transactions__amount", filter=Q(transactions__status="validated"))
    ).order_by("kind", "code", "name"):
        executed = line.executed or ZERO
        rows.append({
            "line": line,
            "executed": executed,
            "remaining": line.planned_amount - executed,
            "rate": _rate(executed, line.planned_amount),
            "over": executed > line.planned_amount,
        })
    return rows`
  },
  {
    id: 'export',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/finance/panel_views.py',
    tech: 'Python · Django',
    pt: {
      title: 'Exportar dados para Excel em segurança',
      problem: 'Um relatório em CSV abre no Excel. Se alguém escrever uma fórmula na descrição de um movimento, o Excel pode executá-la no computador de quem abre o ficheiro.',
      points: [
        'As células que começam por =, +, - ou @ levam um apóstrofo, para o Excel as tratar como texto.',
        'Os números ficam de fora da regra, para os valores negativos continuarem a ser números.',
        'A proteção está numa só classe: quem escreve o relatório não tem de se lembrar dela.',
        'Cada exportação pede permissão e fica registada na auditoria.'
      ]
    },
    en: {
      title: 'Exporting data to Excel safely',
      problem: 'A CSV report opens in Excel. If someone types a formula into a transaction description, Excel may run it on the computer of whoever opens the file.',
      points: [
        'Cells starting with =, +, - or @ get an apostrophe, so Excel treats them as text.',
        'Numbers are exempt from the rule, so negative amounts remain numbers.',
        'The protection lives in one class: whoever writes the report does not have to remember it.',
        'Every export requires permission and goes to the audit log.'
      ]
    },
    code: String.raw`class _SafeCsvWriter:
    """Evita "CSV injection": células que começam por = + - @ seriam fórmulas no Excel."""

    def __init__(self, writer):
        self.w = writer

    def writerow(self, row):
        out = []
        for v in row:
            if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r") and not re.fullmatch(r"[+-]?\d[\d.,]*", v):
                v = "'" + v
            out.append(v)
        self.w.writerow(out)
…
@login_required
@permission_required("finance.view_budgetperiod", raise_exception=True)
def budget_report_csv(request, pk):
    period = get_object_or_404(BudgetPeriod, pk=pk)
    audit.log(request, "download", period, "Relatório CSV")
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="orcamento-{period.pk}.csv"'`
  },
  {
    id: 'scope',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/core/access.py',
    tech: 'Python · Django ORM',
    pt: {
      title: 'Cada pessoa só vê o que lhe pertence',
      problem: 'Ter permissão para ver documentos não quer dizer ver todos. Sem este controlo, bastava mudar o número no endereço para abrir o documento de outro órgão.',
      points: [
        'A regra está num só sítio e é usada pela lista e pela página de cada documento.',
        'O filtro é feito na base de dados: os registos proibidos nem chegam a sair de lá.',
        'Sem permissão, a pessoa só vê o que é público, está aprovado e é a versão atual.'
      ]
    },
    en: {
      title: 'Everyone sees only what is theirs',
      problem: 'Permission to view documents does not mean all documents. Without this check, changing the number in the address would open another body’s document.',
      points: [
        'The rule lives in one place and is used by both the list and each document page.',
        'Filtering happens in the database: forbidden records never leave it.',
        'Without permission, a person sees only what is public, approved and the current version.'
      ]
    },
    code: String.raw`def documents_visible(user):
    from apps.documents.models import DocumentVersion as D

    qs = D.objects.select_related("organization", "category")
    if is_admin(user):
        return qs
    if not user.has_perm("documents.view_documentversion"):
        return qs.filter(visibility=D.VISIBILITY_PUBLIC, status="approved", is_current=True)
    return qs.filter(
        Q(organization_id__in=user_org_ids(user))
        | Q(visibility=D.VISIBILITY_INTERNAL, status__in=["approved", "archived"])
        | Q(visibility=D.VISIBILITY_PUBLIC, status="approved")
    )


def can_view_document(user, doc):
    if doc.is_publicly_available:
        return True
    if not user.is_authenticated:
        return False
    return documents_visible(user).filter(pk=doc.pk).exists()`
  },
  {
    id: 'retention',
    lang: 'python',
    project: 'Plataforma LPDS',
    file: 'apps/privacy/retention.py',
    tech: 'Python · RGPD',
    pt: {
      title: 'Apagar dados pessoais no prazo certo',
      problem: 'O RGPD não deixa guardar dados pessoais para sempre. A limpeza tem de ser automática, mas um erro aqui apaga dados a sério.',
      points: [
        'dry_run conta o que seria apagado sem apagar nada, para confirmar antes.',
        'transaction.atomic garante que, se um passo falhar, a base de dados volta ao estado inicial.',
        'No registo de atividade, apaga só o endereço IP e mantém quem fez o quê.'
      ]
    },
    en: {
      title: 'Deleting personal data on time',
      problem: 'GDPR does not allow keeping personal data forever. The clean-up must be automatic, but a mistake here deletes real data.',
      points: [
        'dry_run counts what would be deleted without deleting anything, to check first.',
        'transaction.atomic makes the database return to its initial state if any step fails.',
        'In the activity log, it clears only the IP address and keeps who did what.'
      ]
    },
    code: String.raw`@transaction.atomic
def apply_retention(dry_run=False):
    """Aplica os prazos. Devolve {chave: n.º de registos afetados}."""
…
    out = {}
…
    qs = Notification.objects.filter(read_at__isnull=False, read_at__lt=_days(365))
    out["notifications"] = qs.count()
    if not dry_run:
        qs.delete()

    qs = AuditLog.objects.filter(ip_address__isnull=False, created_at__lt=_days(183))
    out["audit_ip"] = qs.count()
    if not dry_run:
        qs.update(ip_address=None)
…
    return out`
  },
  {
    id: 'login',
    lang: 'js',
    project: 'DeafCord',
    file: 'server/auth.js',
    tech: 'JavaScript · Node.js',
    pt: {
      title: 'Login que não revela quem tem conta',
      problem: 'Se o servidor responder mais depressa quando o utilizador não existe, um atacante descobre que contas existem só pelo tempo de resposta.',
      points: [
        'Quando a conta não existe, compara na mesma com um hash falso, para gastar um tempo semelhante.',
        'A mensagem de erro é igual nos dois casos.',
        'Os dados recebidos são validados e o valor vai como parâmetro (?), o que evita SQL injection.'
      ]
    },
    en: {
      title: 'A login that does not reveal who has an account',
      problem: 'If the server answers faster when a user does not exist, an attacker can find out which accounts exist from response time alone.',
      points: [
        'When the account does not exist it still compares against a dummy hash, to take a similar time.',
        'The error message is the same in both cases.',
        'Input is validated and the value is passed as a parameter (?), which prevents SQL injection.'
      ]
    },
    code: String.raw`// Hash falso para gastar o mesmo tempo quando o utilizador nao existe (evita descobrir contas pelo tempo de resposta).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);
…
authRouter.post(
    '/login',
    wrap(async (req, res) => {
        const { username, password } = parse(credsSchema, req.body);
        const user = await queryOne('SELECT * FROM users WHERE username = ? COLLATE NOCASE', [username]);
        const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH).then((m) => !!user && m);
        if (!ok) throw new ApiError(401, 'Utilizador ou palavra-passe incorretos.');
        res.json(await issueSession(res, Number(user.id), req));
    })
);`
  },
  {
    id: 'reconnect',
    lang: 'js',
    project: 'DeafCord',
    file: 'app/src/lib/webrtc/MeshCall.ts',
    tech: 'TypeScript · WebRTC',
    pt: {
      title: 'Uma chamada que se recupera sozinha',
      problem: 'Quando a internet falha a meio de uma videochamada, a ligação pode ficar pendurada sem dar erro. Ninguém devia ter de desligar e voltar a ligar.',
      points: [
        'Um temporizador vigia cada ligação e tenta recuperá-la se ela não voltar a tempo.',
        'Só um dos lados reinicia, para os dois não tentarem ao mesmo tempo e chocarem.',
        'Uma falha curta espera 6 segundos, porque muitas vezes a rede volta sozinha.'
      ]
    },
    en: {
      title: 'A call that recovers by itself',
      problem: 'When the internet fails during a video call, the connection can hang without an error. Nobody should have to hang up and call again.',
      points: [
        'A timer watches each connection and tries to recover it if it does not return in time.',
        'Only one side restarts, so both do not try at once and collide.',
        'A short drop waits 6 seconds, because the network often comes back by itself.'
      ]
    },
    code: String.raw`const arm = (ms: number) => {
    if (peer.healTimer) clearTimeout(peer.healTimer);
    peer.healTimer = setTimeout(() => {
        peer.healTimer = undefined;
        if (this.peers.get(peerId) !== peer || pc.connectionState === 'connected' || pc.connectionState === 'closed') return;
        if (!peer.polite) pc.restartIce();
        arm(15_000); // se continuar mal, tenta outra vez
    }, ms);
};
arm(20_000);
…
pc.onconnectionstatechange = () => {
    this.ev.onPeerConnState?.(peerId, pc.connectionState);
    if (pc.connectionState === 'connected' && !peer.audioTuned) {
        peer.audioTuned = true;
        void this.tuneAudio(peer);
    }
    if (pc.connectionState === 'connected' || pc.connectionState === 'closed') {
        if (peer.healTimer) clearTimeout(peer.healTimer);
        peer.healTimer = undefined;
    } else if (pc.connectionState === 'failed') {
        if (!peer.polite) pc.restartIce();
        arm(15_000);
    } else if (pc.connectionState === 'disconnected') {
        arm(6_000);
    }
};`
  },
  {
    id: 'sandbox',
    lang: 'python',
    project: 'GameStudioAI',
    file: 'src/gamestudioai/tools/sandbox.py',
    tech: 'Python',
    pt: {
      title: 'Impedir a IA de sair da pasta do projeto',
      problem: 'Uma IA que lê e escreve ficheiros pode pedir um caminho errado, como ../../ ou um ficheiro com palavras-passe.',
      points: [
        'O caminho é resolvido primeiro, por isso truques com ../ são apanhados.',
        'Escrever tem regras mais apertadas do que ler.',
        'Ficheiros secretos, como .env ou chaves, são sempre recusados, mesmo dentro do projeto.',
        'Cada recusa diz o motivo.'
      ]
    },
    en: {
      title: 'Keeping the AI inside the project folder',
      problem: 'An AI that reads and writes files may ask for a wrong path, such as ../../ or a file with passwords.',
      points: [
        'The path is resolved first, so ../ tricks are caught.',
        'Writing has stricter rules than reading.',
        'Secret files, such as .env or keys, are always refused, even inside the project.',
        'Every refusal states its reason.'
      ]
    },
    code: String.raw`def resolve(self, raw: str, *, write: bool = False) -> Path:
    _check_syntax(raw)
    candidate = Path(raw)
    if not candidate.is_absolute():
        candidate = self.root / candidate
    resolved = candidate.resolve()

    if not _within(resolved, self.root):
        if write or not any(_within(resolved, extra) for extra in self.extra_read_paths):
            raise SandboxError(f"Path is outside the project: {raw}")
    if self.is_secret(resolved):
        raise SandboxError(f"Access to secret files is not allowed: {raw}")
    if write and self.is_vcs_metadata(resolved):
        raise SandboxError(f"Path is protected: version control metadata is managed by its own tools: {raw}")
    if write:
        for protected in self.protected_writes:
            if _within(resolved, protected):
                raise SandboxError(f"Path is protected and cannot be modified: {raw}")
    return resolved`
  },
  {
    id: 'interface',
    lang: 'csharp',
    project: 'Atom Gauntlet: Protocol',
    file: 'Scripts/Interacao/PlayerInteractor.cs',
    tech: 'C# · Unity',
    repo: 'https://github.com/Rafapincarvalho/AtomGauntletGameplayCode',
    pt: {
      title: 'Uma interface para todos os objetos',
      problem: 'O jogador interage com portas, alavancas e itens. Sem um contrato comum, cada objeto novo obrigava a mexer no código do jogador.',
      points: [
        'O jogador só conhece a interface IInteractable, nunca o tipo concreto do objeto.',
        'Juntar um objeto novo é criar uma classe. O código que já funciona não muda.',
        'É o mesmo princípio que num programa de gestão permite, por exemplo, vários tipos de documento com as mesmas operações.'
      ]
    },
    en: {
      title: 'One interface for every object',
      problem: 'The player interacts with doors, levers and items. Without a shared contract, every new object meant changing the player code.',
      points: [
        'The player only knows the IInteractable interface, never the concrete type.',
        'Adding a new object means writing one class. Working code stays untouched.',
        'It is the same principle that lets business software treat, for example, several document types with the same operations.'
      ]
    },
    code: String.raw`public interface IInteractable
{
    bool CanInteract();
    float GetHoldDuration();
    string GetInteractionText();
    void Interact();
…
}
…
foreach (Collider hit in hits)
{
    IInteractable interactable = hit.GetComponent<IInteractable>();

    if (interactable == null || !interactable.CanInteract())
        continue;

    float distance = Vector3.Distance(transform.position, hit.transform.position);

    if (distance < closestDistance)
    {
        closestDistance = distance;
        currentInteractable = interactable;
    }
}`
  },
  {
    id: 'settings',
    lang: 'csharp',
    project: 'Rack Rush',
    file: 'Assets/Scripts/Core/Definicoes.cs',
    tech: 'C# · Unity',
    repo: 'https://github.com/Rafapincarvalho/rack-rush',
    pt: {
      title: 'Um ecrã gerado a partir de dados',
      problem: 'O jogo tem cerca de 40 definições. Desenhar e ligar cada uma à mão seria repetitivo e fácil de errar.',
      points: [
        'Cada definição é descrita por dados: tipo, título, limites e valor inicial.',
        'O menu lê a lista e constrói a interface sozinho.',
        'Acrescentar uma opção é escrever uma linha. A mesma ideia serve para formulários num programa de gestão.'
      ]
    },
    en: {
      title: 'A screen generated from data',
      problem: 'The game has around 40 settings. Drawing and wiring each one by hand would be repetitive and error-prone.',
      points: [
        'Each setting is described by data: type, title, limits and default value.',
        'The menu reads the list and builds the interface by itself.',
        'Adding an option is one line. The same idea works for forms in business software.'
      ]
    },
    code: String.raw`/// <summary>Uma definicao do jogo (descrita por dados: o menu constroi a interface a partir disto).</summary>
public class Def
{
    public string Id, Titulo, Desc;
    public TipoDef Tipo;
    public float Min, Max = 1f, Padrao;
…
    public string[] Opcoes;
}
…
Cat("ÁUDIO",
    Sl("volume", "Volume geral", "Volume principal de todo o jogo.", 0f, 1f, 0.8f, "0", 100f, "%"),
    Sl("volEfeitos", "Volume dos efeitos", "Choque das bolas, tabelas, caçapas, taco e avisos sonoros.", 0f, 1f, 1f, "0", 100f, "%"),
    Int("mudoSemFoco", "Silenciar quando a janela perde o foco", "O som pára se mudares para outra janela.", true)),`
  },
  {
    id: 'physics',
    lang: 'csharp',
    project: 'Rack Rush',
    file: 'Assets/Scripts/Bilhar/BilharSim.cs',
    tech: 'C# · Unity',
    repo: 'https://github.com/Rafapincarvalho/rack-rush/blob/HEAD/Assets/Scripts/Bilhar/BilharSim.cs',
    pt: {
      title: 'Física que dá sempre o mesmo resultado',
      problem: 'Se a física depender da velocidade do computador, a mesma tacada acaba de forma diferente em cada PC. Num jogo com bot e modo online, isso não pode acontecer.',
      points: [
        'O tempo é acumulado e gasto em passos fixos de 1/480 de segundo, seja qual for o número de imagens por segundo.',
        'O limite de 200 passos evita que o jogo bloqueie depois de uma pausa longa.',
        'O bot usa o mesmo simulador para testar jogadas antes de jogar.'
      ]
    },
    en: {
      title: 'Physics that always give the same result',
      problem: 'If physics depend on computer speed, the same shot ends differently on each PC. In a game with a bot and an online mode, that cannot happen.',
      points: [
        'Time is accumulated and spent in fixed steps of 1/480 of a second, whatever the frame rate.',
        'The 200-step limit keeps the game from freezing after a long pause.',
        'The bot uses the same simulator to test shots before playing.'
      ]
    },
    code: String.raw`public void Avancar(float dt)
{
    acc += dt;
    int guarda = 0;
    while (acc >= H && guarda++ < 200) { Passo(H); acc -= H; }
    if (guarda >= 200) acc = 0;
}`
  },
  {
    id: 'city',
    lang: 'csharp',
    project: '9h40',
    file: 'Assets/Scripts/Core/Cidade.cs',
    tech: 'C# · Unity',
    pt: {
      title: 'Uma compra que não pode falhar',
      problem: 'No fim do jogo, as notas servem para reconstruir Lisboa. Cada obra tem dois caminhos, só se pode escolher um e a escolha é permanente.',
      points: [
        'Comprar volta a confirmar tudo, mesmo que o botão já esteja bloqueado no ecrã.',
        'Se algo não estiver certo, sai logo: nem tira notas nem grava.',
        'O resto do jogo só pergunta Tem(obra, escolha) e não precisa de saber como está guardado.',
        'Programação feita em conjunto com Afonso Magalhães.'
      ]
    },
    en: {
      title: 'A purchase that must not go wrong',
      problem: 'At the end of the game, notes are used to rebuild Lisbon. Each building has two paths, only one can be chosen and the choice is permanent.',
      points: [
        'Comprar checks everything again, even if the button is already disabled on screen.',
        'If something is not right, it exits at once: it takes no notes and saves nothing.',
        'The rest of the game only asks Tem(building, choice) and does not need to know how it is stored.',
        'Programmed together with Afonso Magalhães.'
      ]
    },
    code: String.raw`public static int Estado(int i) { return PlayerPrefs.GetInt(Chave(i), 0); }
public static bool Feita(int i) { return Estado(i) != 0; }
public static bool Tem(int slot, int escolha) { return Estado(slot) == escolha; }

public static bool PodeComprar(int i)
{
    return !Feita(i) && Progresso.Banco >= slots[i].custo;
}

public static bool Comprar(int i, int escolha)
{
    if (!PodeComprar(i) || (escolha != 1 && escolha != 2)) return false;
    Progresso.Depositar(-slots[i].custo);
    PlayerPrefs.SetInt(Chave(i), escolha);
    PlayerPrefs.Save();
    return true;
}`
  }
];
