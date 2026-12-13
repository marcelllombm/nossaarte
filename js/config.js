/* Dados comerciais centralizados. Use apenas informações confirmadas. */
window.NOSSA_ARTE = Object.freeze({
  whatsapp: '5582999655907',
  phoneDisplay: '(82) 99965-5907',
  hours: 'Segunda a sexta, das 9h às 18h',
  address: '', // Preencher quando o endereço for confirmado.
  instagram: '', // URL oficial; o link só aparece quando configurado.
  greeting: 'Olá, Nossa Arte! Gostaria de conversar sobre um projeto de comunicação visual.',
  whatsappURL(message) {
    return `https://wa.me/${this.whatsapp}?text=${encodeURIComponent(message)}`;
  }
});
