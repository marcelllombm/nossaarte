// Servidor MCP somente leitura (Streamable HTTP, respostas JSON, sem sessão).
// Nenhuma ferramenta envia mensagens nem grava dados.
export const SERVER = { name: 'nossaarte', title: 'Nossa Arte', version: '1.2.0' };
const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const BASE = 'https://www.nossaarte.com.br';
const WHATSAPP = '5582999655907';

const SERVICES = [
  { nome: 'Fachadas e letreiros', descricao: 'A primeira impressão que fica. Fachadas em ACM, letras-caixa em aço, acrílico ou PVC e iluminação em LED.', url: `${BASE}/#fachadas-e-letreiros` },
  { nome: 'Impressão digital', descricao: 'Ideias grandes merecem alta definição. Lonas, banners, faixas e painéis com cores vivas e acabamento preciso.', url: `${BASE}/#impressao-digital` },
  { nome: 'Adesivação e envelopamento', descricao: 'Superfícies que comunicam. Adesivos personalizados para vitrines, ambientes corporativos e envelopamento de frotas.', url: `${BASE}/#adesivacao-e-envelopamento` },
  { nome: 'Sinalização', descricao: 'Direção com identidade. Placas, totens e sinalização interna e externa que orientam e valorizam a sua marca.', url: `${BASE}/#sinalizacao` },
  { nome: 'Displays e PDV', descricao: 'Presença no momento da decisão. Expositores, wobblers e estruturas para pontos de venda, feiras e eventos.', url: `${BASE}/#displays-e-pdv` },
  { nome: 'Projetos especiais', descricao: 'Sua ideia não cabe em uma categoria? Criamos peças em acrílico, corte a laser e soluções exclusivas sob medida.', url: `${BASE}/#projetos-especiais` }
];

const CONTACT = {
  nome: 'Nossa Arte',
  telefone: '(82) 99965-5907',
  whatsapp: `https://wa.me/${WHATSAPP}`,
  horario: 'Segunda a sexta, das 9h às 18h',
  instagram: 'https://www.instagram.com/agencianossaarte/',
  endereco: 'Rua Costa Cavalcante, 1053, Cavaco, Arapiraca – AL, CEP 57306-420',
  contato: `${BASE}/contato.html`
};

const noArgs = { type: 'object', properties: {}, additionalProperties: false };
const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const OTHER = 'Preciso de orientação';

const TOOLS = [
  {
    name: 'listar_servicos', title: 'Listar serviços',
    description: 'Lista os serviços da Nossa Arte com descrição e link.',
    inputSchema: noArgs, annotations: readOnly,
    run: () => SERVICES
  },
  {
    name: 'obter_contato', title: 'Obter contato',
    description: 'Consulta endereço, telefone, WhatsApp e horário de atendimento.',
    inputSchema: noArgs, annotations: readOnly,
    run: () => CONTACT
  },
  {
    name: 'iniciar_orcamento', title: 'Preparar orçamento',
    description: 'Prepara um link de WhatsApp para a pessoa revisar e enviar. Não envia mensagens.',
    inputSchema: {
      type: 'object',
      properties: {
        servico: { type: 'string', enum: [...SERVICES.map(s => s.nome), OTHER] },
        detalhes: { type: 'string', maxLength: 2000, description: 'Medidas, quantidades ou prazo. Evite dados pessoais.' }
      },
      required: ['servico'],
      additionalProperties: false
    },
    annotations: readOnly,
    run: ({ servico, detalhes = '' } = {}) => {
      if (servico !== OTHER && !SERVICES.some(s => s.nome === servico)) {
        throw new Error('Escolha um dos serviços ou “Preciso de orientação”.');
      }
      if (typeof detalhes !== 'string' || detalhes.length > 2000) {
        throw new Error('Informe até 2.000 caracteres de detalhes.');
      }
      const text = ['Olá, Nossa Arte! Gostaria de solicitar um orçamento.', servico, detalhes.trim()]
        .filter(Boolean).join('\n');
      return { link: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, observacao: 'Revise a mensagem antes de enviar.' };
    }
  }
];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id',
  'Access-Control-Max-Age': '86400'
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }
});
const error = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

function handle(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return error(msg?.id, -32600, 'Invalid Request');
  const { id, method, params = {} } = msg;
  if (id === undefined) return null; // notificação: sem resposta
  switch (method) {
    case 'initialize':
      return {
        jsonrpc: '2.0', id, result: {
          protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER,
          instructions: 'Dados públicos da Nossa Arte. Ferramentas somente leitura; nenhuma envia mensagens.'
        }
      };
    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };
    case 'tools/list':
      return { jsonrpc: '2.0', id, result: { tools: TOOLS.map(({ run, ...tool }) => tool) } };
    case 'tools/call': {
      const tool = TOOLS.find(t => t.name === params.name);
      if (!tool) return error(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const data = tool.run(params.arguments ?? {});
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: Array.isArray(data) ? { itens: data } : data } };
      } catch (e) {
        return { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: e.message }] } };
      }
    }
    default:
      return error(id, -32601, 'Method not found');
  }
}

export async function mcp(request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST, OPTIONS', ...CORS } });
  }
  let body;
  try { body = await request.json(); } catch { return json(error(null, -32700, 'Parse error'), 400); }
  const replies = (Array.isArray(body) ? body : [body]).map(handle).filter(Boolean);
  if (!replies.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? replies : replies[0]);
}
