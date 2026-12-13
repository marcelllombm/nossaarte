/* Dados comerciais centralizados. Use apenas informações confirmadas. */
window.NOSSA_ARTE = Object.freeze({
  whatsapp: '5582999655907',
  phoneDisplay: '(82) 99965-5907',
  hours: 'Segunda a sexta, das 9h às 18h',
  address: 'Rua Costa Cavalcante, 1053, Cavaco, Arapiraca – AL, CEP 57306-420',
  instagram: 'https://www.instagram.com/agencianossaarte/', // URL oficial; o link só aparece quando configurado.
  greeting: 'Olá, Nossa Arte! Gostaria de conversar sobre um projeto de comunicação visual.',
  whatsappURL(message) {
    return `https://wa.me/${this.whatsapp}?text=${encodeURIComponent(message)}`;
  }
});
