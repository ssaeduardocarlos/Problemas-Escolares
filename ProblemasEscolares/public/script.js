// =========================================
// FUNÇÃO PARA CONVERTER TEXTO EM TEXTO SEGURO
// =========================================

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caractere]);
}

// =========================================
// BUSCAR PROBLEMAS NO BACKEND
// =========================================

async function buscarProblemas() {
    const resposta = await fetch('/problemas');

    if (!resposta.ok) {
        throw new Error('Não foi possível carregar os problemas.');
    }

    return await resposta.json();
}

// =========================================
// CADASTRAR PROBLEMA - POST
// =========================================

const formulario = document.getElementById('form-problema');

if (formulario) {
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();

        const dados = Object.fromEntries(new FormData(formulario));

        try {
            const resposta = await fetch('/problemas', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dados)
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.mensagem || 'Erro ao cadastrar.');
            }

            alert('Problema cadastrado com sucesso!');
            formulario.reset();
            window.location.href = 'problemas.html';
        } catch (erro) {
            alert(erro.message);
        }
    });
}

// =========================================
// PÁGINA INICIAL - CONTADORES E MAIS VOTADOS
// =========================================

async function carregarInicio() {
    const area = document.getElementById('problemas-votados');
    if (!area) return;

    try {
        const dados = await buscarProblemas();

        const ativos = dados.filter(p => p.status === 'ativo');
        const solucionados = dados.filter(p => p.status === 'solucionado');
        const totalVotos = dados.reduce((total, p) => total + (Number(p.votos) || 0), 0);

        document.getElementById('total-ativos').textContent = ativos.length;
        document.getElementById('total-solucionados').textContent = solucionados.length;
        document.getElementById('total-votos').textContent = totalVotos;

        const maisVotados = [...ativos]
            .sort((a, b) => (b.votos || 0) - (a.votos || 0))
            .slice(0, 3);

        area.innerHTML = '';

        if (maisVotados.length === 0) {
            area.innerHTML = '<p>Nenhum problema cadastrado ainda.</p>';
            return;
        }

        maisVotados.forEach((problema, indice) => {
            area.innerHTML += `
                <div class="problema">
                    <div class="numero">${indice + 1}</div>
                    <div class="informacao">
                        <h3>${escaparHTML(problema.nome)}</h3>
                        <p>${escaparHTML(problema.local)}</p>
                    </div>
                    <div class="votos">${Number(problema.votos) || 0} votos</div>
                </div>
            `;
        });
    } catch (erro) {
        area.innerHTML = `<p>${escaparHTML(erro.message)}</p>`;
    }
}

// =========================================
// LISTAR PROBLEMAS ATIVOS - GET
// =========================================

async function listarProblemas() {
    const lista = document.getElementById('lista-problemas');
    if (!lista) return;

    try {
        const dados = await buscarProblemas();
        const ativos = dados
            .filter(p => p.status === 'ativo')
            .sort((a, b) => (b.votos || 0) - (a.votos || 0));

        const quantidade = document.getElementById('quantidade-ativos');
        if (quantidade) {
            quantidade.textContent = `${ativos.length} problemas ativos`;
        }

        lista.innerHTML = '';

        if (ativos.length === 0) {
            lista.innerHTML = '<p>Nenhum problema ativo no momento.</p>';
            return;
        }

        ativos.forEach((problema, indice) => {
            lista.innerHTML += `
                <div class="problema grande">
                    <div class="numero">${indice + 1}</div>
                    <div class="informacao">
                        <h2>${escaparHTML(problema.nome)}</h2>
                        <p>${escaparHTML(problema.local)}</p>
                        <p>${escaparHTML(problema.descricao)}</p>
                        <p>Categoria: ${escaparHTML(problema.categoria)}</p>
                    </div>
                    <div class="votos">
                        <h2>${Number(problema.votos) || 0}</h2>
                        <p>votos</p>
                    </div>
                    <div class="acoes">
                        <button onclick="votar(${problema.id})">Votar</button>
                        <button onclick="solucionarProblema(${problema.id})">Resolver</button>
                        <button onclick="excluirProblema(${problema.id})">Excluir</button>
                    </div>
                </div>
            `;
        });
    } catch (erro) {
        lista.innerHTML = `<p>${escaparHTML(erro.message)}</p>`;
    }
}

// =========================================
// LISTAR SOLUCIONADOS - GET
// =========================================

async function listarSolucionados() {
    const lista = document.getElementById('lista-solucionados');
    if (!lista) return;

    try {
        const dados = await buscarProblemas();
        const solucionados = dados.filter(p => p.status === 'solucionado');

        const quantidade = document.getElementById('quantidade-solucionados');
        if (quantidade) {
            quantidade.textContent = `${solucionados.length} problemas resolvidos`;
        }

        lista.innerHTML = '';

        if (solucionados.length === 0) {
            lista.innerHTML = '<p>Nenhum problema solucionado ainda.</p>';
            return;
        }

        solucionados.forEach(problema => {
            lista.innerHTML += `
                <div class="solucionado">
                    <div class="check">✓</div>
                    <div>
                        <h2>${escaparHTML(problema.nome)}</h2>
                        <p>${escaparHTML(problema.local)}</p>
                        <p>Resolvido em ${escaparHTML(problema.dataSolucao || problema.data)}</p>
                    </div>
                    <div class="status">RESOLVIDO</div>
                    <div class="acoes">
                        <button onclick="excluirProblema(${problema.id})">Excluir</button>
                    </div>
                </div>
            `;
        });
    } catch (erro) {
        lista.innerHTML = `<p>${escaparHTML(erro.message)}</p>`;
    }
}

// =========================================
// VOTAR - PATCH
// =========================================

async function votar(id) {
    try {
        const resposta = await fetch(`/problemas/${id}/votar`, {
            method: 'PATCH'
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || 'Não foi possível votar.');
        }

        await atualizarPagina();
    } catch (erro) {
        alert(erro.message);
    }
}

// =========================================
// SOLUCIONAR - PATCH
// =========================================

async function solucionarProblema(id) {
    if (!confirm('Deseja marcar este problema como solucionado?')) return;

    try {
        const resposta = await fetch(`/problemas/${id}/solucionar`, {
            method: 'PATCH'
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || 'Erro ao solucionar problema.');
        }

        alert('Problema solucionado!');
        await atualizarPagina();
    } catch (erro) {
        alert(erro.message);
    }
}

// =========================================
// EXCLUIR - DELETE
// =========================================

async function excluirProblema(id) {
    if (!confirm('Deseja realmente excluir este problema?')) return;

    try {
        const resposta = await fetch(`/problemas/${id}`, {
            method: 'DELETE'
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || 'Erro ao excluir problema.');
        }

        alert('Problema excluído!');
        await atualizarPagina();
    } catch (erro) {
        alert(erro.message);
    }
}

// =========================================
// ATUALIZAR A PÁGINA ATUAL
// =========================================

async function atualizarPagina() {
    await Promise.all([
        carregarInicio(),
        listarProblemas(),
        listarSolucionados()
    ]);
}

atualizarPagina();
