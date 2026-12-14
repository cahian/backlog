const Filtros = (() => {
  const id = nome => document.getElementById(nome);
  const simples = ['q', 'ordem', 'empresa', 'top', 'de', 'ate', 'nota', 'votos', 'confianca', 'ptbr', 'fisica', 'acervo', 'tipo'];
  const multiplos = { genero: 'Gêneros', plataforma: 'Plataformas' };
  const controle = nome => id(nome === 'q' ? 'busca' : nome);
  const padroes = { ordem: 'nota', acervo: window.Rank?.apenasNintendo ? 'nintendo' : '' };
  const inicial = nome => padroes[nome] || '';
  const vazio = nome => nome === 'ordem' ? 'nota' : '';
  const selecionados = nome => [...id(nome).querySelectorAll('input:checked')].map(e => e.value);

  function faceta(nome, itens, rotulo, contagem = null) {
    const opcoes = [...new Set(itens)].sort((a, b) => {
      if (contagem) {
        const diferenca = (contagem.get(b) || 0) - (contagem.get(a) || 0);
        if (diferenca) return diferenca;
      }
      return rotulo(a).localeCompare(rotulo(b), 'pt-BR');
    });
    for (const valor of opcoes) {
      const label = document.createElement('label');
      const campo = document.createElement('input');
      campo.type = 'checkbox';
      campo.value = valor;
      campo.dataset.rotulo = rotulo(valor);
      const contador = document.createElement('small');
      label.append(campo, campo.dataset.rotulo, contador);
      id(nome).append(label);
    }
  }

  function montar(catalogo) {
    faceta('genero', catalogo.flatMap(i => i.generos), Catalogo.generoPt);
    const contagemPlataformas = Catalogo.contarPlataformas(catalogo);
    faceta('plataforma', catalogo.flatMap(i => i.plataformas), p => p, contagemPlataformas);
    const empresas = [...new Set(catalogo.flatMap(i => i.empresas))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    id('empresas').replaceChildren(...empresas.map(e => new Option(e, e)));
    restaurar(new URLSearchParams(location.search));
  }

  function restaurar(parametros, usarPadrao = true) {
    for (const nome of simples) {
      const campo = controle(nome);
      const base = usarPadrao ? inicial(nome) : vazio(nome);
      let valor = parametros.has(nome) ? parametros.get(nome) : base;
      if (nome === 'fisica' && valor === 'sim') valor = 'completa';
      if (nome === 'acervo' && ['meus', 'nintendo_pc', 'pc'].includes(valor)) valor = 'nintendo';
      campo.value = campo.maxLength > 0 ? valor.slice(0, campo.maxLength) : valor;
      if (nome === 'ordem' && !campo.value) campo.value = 'nota';
    }
    for (const nome of Object.keys(multiplos)) {
      const valores = new Set(parametros.getAll(nome));
      id(nome).querySelectorAll('input').forEach(e => { e.checked = valores.has(e.value); });
    }
  }

  function limpar() {
    restaurar(new URLSearchParams(), false);
  }

  const numericos = new Set(['nota', 'votos', 'confianca']);
  const campoAtivo = (f, nome) => f[nome] !== '' && (!numericos.has(nome) || Number(f[nome]) > 0);

  function ler() {
    const f = Object.fromEntries(simples.map(nome => [nome, controle(nome).value.trim()]));
    let ativos = simples.filter(nome => nome !== 'ordem' && nome !== 'q' && campoAtivo(f, nome)).length;
    for (const [nome, titulo] of Object.entries(multiplos)) {
      f[nome] = selecionados(nome);
      ativos += f[nome].length;
      id('res-' + nome).textContent = f[nome].length ? titulo + ' (' + f[nome].length + ')' : titulo;
    }
    id('alternar').textContent = ativos ? 'Filtros (' + ativos + ')' : 'Filtros';
    id('limpar').hidden = !ativos && !f.q && f.ordem === 'nota';
    return f;
  }

  function mensagemDeErro(f) {
    for (const nome of ['de', 'ate', 'nota', 'votos', 'confianca']) {
      const campo = id(nome);
      if (!campo.validity.valid) return 'Confira o valor em “' + campo.labels[0].textContent.trim() + '”.';
    }
    return f.de && f.ate && Number(f.de) > Number(f.ate) ? 'O ano final deve ser igual ou posterior ao ano inicial.' : '';
  }

  function mostrarAtivos(f) {
    const itens = [];
    function opcao(texto, remover) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.textContent = texto + ' ×';
      botao.setAttribute('aria-label', 'Remover filtro ' + texto);
      botao.addEventListener('click', () => {
        const campo = remover();
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        (id('ativos').firstElementChild || id('alternar')).focus();
      });
      itens.push(botao);
    }
    for (const nome of Object.keys(multiplos)) {
      for (const campo of id(nome).querySelectorAll('input:checked')) {
        opcao(campo.dataset.rotulo, () => { campo.checked = false; return campo; });
      }
    }
    const rotuloSelect = nome => {
      const opt = id(nome).selectedOptions[0];
      return opt ? (opt.dataset.chip || opt.textContent) : '';
    };
    const textos = { empresa: f.empresa, de: 'A partir de ' + f.de, ate: 'Até ' + f.ate,
      nota: 'Nota ≥ ' + f.nota.replace('.', ','), votos: 'Votos ≥ ' + Number(f.votos).toLocaleString('pt-BR'),
      confianca: 'Confiança ≥ ' + f.confianca.replace('.', ',') + '%',
      ptbr: rotuloSelect('ptbr'),
      fisica: rotuloSelect('fisica'),
      acervo: rotuloSelect('acervo'),
      top: rotuloSelect('top'),
      tipo: rotuloSelect('tipo') };
    for (const [nome, texto] of Object.entries(textos)) {
      if (campoAtivo(f, nome)) opcao(texto, () => { const campo = id(nome); campo.value = ''; return campo; });
    }
    id('ativos').replaceChildren(...itens);
    id('ativos').hidden = !itens.length;
  }

  function mostrarContagens(catalogo, f) {
    for (const nome of Object.keys(multiplos)) {
      const contagens = Catalogo.contagens(catalogo, f, nome);
      const container = id(nome);
      const labels = [...container.querySelectorAll('label')];
      for (const label of labels) {
        const campo = label.querySelector('input');
        const n = contagens.get(campo.value) || 0;
        campo.disabled = !campo.checked && !n;
        label.querySelector('small').textContent = n.toLocaleString('pt-BR');
        label.dataset.contagem = String(n);
      }
      if (nome === 'plataforma') {
        labels.sort((a, b) => {
          const ca = a.querySelector('input').checked ? 1 : 0;
          const cb = b.querySelector('input').checked ? 1 : 0;
          if (ca !== cb) return cb - ca;
          const na = Number(a.dataset.contagem || 0);
          const nb = Number(b.dataset.contagem || 0);
          if (na !== nb) return nb - na;
          return a.querySelector('input').dataset.rotulo.localeCompare(b.querySelector('input').dataset.rotulo, 'pt-BR');
        });
        container.replaceChildren(...labels);
      }
    }
  }

  function gravar(f) {
    const url = new URL(location.href);
    for (const nome of simples) {
      if (f[nome] !== inicial(nome)) url.searchParams.set(nome, f[nome]);
      else url.searchParams.delete(nome);
    }
    for (const nome of Object.keys(multiplos)) {
      url.searchParams.delete(nome);
      f[nome].forEach(v => url.searchParams.append(nome, v));
    }
    history.replaceState(null, '', url);
  }
  return { montar, restaurar, limpar, ler, gravar, mensagemDeErro, mostrarAtivos, mostrarContagens };
})();
