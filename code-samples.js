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
    id: 'sql',
    lang: 'sql',
    project: 'SportPredict',
    file: 'db/schema.sql',
    tech: 'SQL · PostgreSQL',
    pt: {
      title: 'Dados que não se podem alterar',
      problem: 'Dois problemas comuns com dados: o mesmo registo tem códigos diferentes em cada fornecedor, e há registos que nunca podem ser editados depois de criados.',
      points: [
        'A tabela de equivalências liga o código de cada fornecedor a um único registo nosso.',
        'unique e check deixam a própria base de dados recusar duplicados e valores inválidos.',
        'O trigger bloqueia UPDATE e DELETE, seja qual for o programa que tente.'
      ]
    },
    en: {
      title: 'Data that cannot be changed',
      problem: 'Two common data problems: the same record has a different code at each provider, and some records must never be edited once created.',
      points: [
        'The alias table links each provider’s code to a single record of ours.',
        'unique and check let the database itself refuse duplicates and invalid values.',
        'The trigger blocks UPDATE and DELETE, whichever program tries it.'
      ]
    },
    code: String.raw`-- Normalização de entidades: mapeia IDs de cada fornecedor para o ID canónico
create table entity_aliases (
  id bigserial primary key,
  entity_type text not null check (entity_type in ('team','athlete','competition','venue','event')),
  canonical_id int not null,
  provider text not null, provider_id text not null, alias_name text,
  unique (entity_type, provider, provider_id)
);
…
create or replace function forbid_mutation() returns trigger language plpgsql as
$$ begin raise exception 'tabela % é imutável', tg_table_name; end $$;
create trigger predictions_immutable before update or delete on predictions
  for each row execute function forbid_mutation();`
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
  }
];
