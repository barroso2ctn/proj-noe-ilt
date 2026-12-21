// Erro "esperado" da API: vira uma resposta JSON com o status indicado.
export class ErroApi extends Error {
  constructor(status, mensagem, campo) {
    super(mensagem);
    this.status = status;
    this.campo = campo; // campo do formulário com problema, quando houver
  }
}
