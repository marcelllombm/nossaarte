/* Ferramentas públicas da página inicial. Nenhuma lê o formulário do visitante. */
(() => {
  'use strict';
  const context = document.modelContext ?? navigator.modelContext;
  if (typeof context?.registerTool !== 'function') return;

  const config = window.NOSSA_ARTE;
  const base = document.querySelector('link[rel="canonical"]').href;
  const services = [...document.querySelectorAll('#servicos .service-card')].map(card => ({
    nome: card.querySelector('h3').textContent.trim(),
    descricao: card.querySelector('p').textContent.trim().replace(/\s+/g, ' '),
    url: new URL('#' + card.id, base).href
  }));
  const noArgs = { type: 'object', properties: {}, additionalProperties: false };

  async function register(name, description, inputSchema, handler) {
    try {
      await context.registerTool({
        name, description, inputSchema,
        execute: async args => {
          const text = JSON.stringify(handler(args));
          return document.modelContext ? text : { content: [{ type: 'text', text }] };
        }
      });
    } catch (error) {
      console.warn('WebMCP indisponível para', name, error);
    }
  }

  register('listar_servicos', 'Lista os serviços da Nossa Arte com descrição e link.', noArgs,
    () => services);

  register('obter_contato', 'Consulta endereço, telefone, WhatsApp e horário de atendimento.', noArgs,
    () => ({
      nome: 'Nossa Arte',
      telefone: config.phoneDisplay,
      whatsapp: 'https://wa.me/' + config.whatsapp,
      horario: config.hours,
      endereco: config.address || undefined,
      instagram: config.instagram || undefined,
      contato: new URL('contato.html', base).href
    }));

  register('iniciar_orcamento', 'Prepara um link de WhatsApp para revisão, sem enviar mensagens.', {
    type: 'object',
    properties: {
      servico: { type: 'string', enum: [...services.map(service => service.nome), 'Preciso de orientação'] },
      detalhes: { type: 'string', maxLength: 2000, description: 'Medidas, quantidades ou prazo. Evite dados pessoais.' }
    },
    required: ['servico'],
    additionalProperties: false
  }, ({ servico, detalhes = '' } = {}) => {
    if (servico !== 'Preciso de orientação' && !services.some(service => service.nome === servico)) {
      return { erro: 'Escolha um dos serviços ou selecione “Preciso de orientação”.' };
    }
    if (typeof detalhes !== 'string' || detalhes.length > 2000) {
      return { erro: 'Informe até 2.000 caracteres de detalhes.' };
    }
    const message = ['Olá, Nossa Arte! Gostaria de solicitar um orçamento.', servico, detalhes.trim()]
      .filter(Boolean).join('\n');
    return { link: config.whatsappURL(message) };
  });
})();
