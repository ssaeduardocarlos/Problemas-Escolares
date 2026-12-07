import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dadosFilePath = path.join(__dirname, 'dados.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function lerDados() {
    try {
        const dados = fs.readFileSync(dadosFilePath, 'utf-8');
        return JSON.parse(dados);
    } catch (erro) {
        return [];
    }
}

function salvarDados(dados) {
    fs.writeFileSync(dadosFilePath, JSON.stringify(dados, null, 2));
}

// CREATE - cadastrar problema
app.post('/problemas', (req, res) => {
    const dados = lerDados();
    const { nome, sala, categoria, descricao, local } = req.body;

    if (!nome || !descricao || !local) {
        return res.status(400).json({
            mensagem: 'Preencha o nome, a descrição e o local.'
        });
    }

    const novoProblema = {
        id: Date.now(),
        nome,
        sala: sala || '',
        categoria: categoria || 'Outro',
        descricao,
        local,
        votos: 0,
        status: 'ativo',
        data: new Date().toLocaleDateString('pt-BR')
    };

    dados.push(novoProblema);
    salvarDados(dados);

    res.status(201).json({
        mensagem: 'Problema cadastrado com sucesso!',
        problema: novoProblema
    });
});

// READ - listar todos
app.get('/problemas', (req, res) => {
    res.json(lerDados());
});

// READ - buscar por ID
app.get('/problemas/:id', (req, res) => {
    const problema = lerDados().find(
        item => item.id === Number(req.params.id)
    );

    if (!problema) {
        return res.status(404).json({ mensagem: 'Problema não encontrado.' });
    }

    res.json(problema);
});

// UPDATE - editar dados
app.put('/problemas/:id', (req, res) => {
    const dados = lerDados();
    const indice = dados.findIndex(
        item => item.id === Number(req.params.id)
    );

    if (indice === -1) {
        return res.status(404).json({ mensagem: 'Problema não encontrado.' });
    }

    dados[indice] = {
        ...dados[indice],
        ...req.body,
        id: dados[indice].id
    };

    salvarDados(dados);
    res.json({
        mensagem: 'Problema atualizado com sucesso!',
        problema: dados[indice]
    });
});

// UPDATE - marcar como solucionado
app.patch('/problemas/:id/solucionar', (req, res) => {
    const dados = lerDados();
    const problema = dados.find(
        item => item.id === Number(req.params.id)
    );

    if (!problema) {
        return res.status(404).json({ mensagem: 'Problema não encontrado.' });
    }

    problema.status = 'solucionado';
    problema.dataSolucao = new Date().toLocaleDateString('pt-BR');

    salvarDados(dados);
    res.json({ mensagem: 'Problema solucionado com sucesso!' });
});

// UPDATE - adicionar voto
app.patch('/problemas/:id/votar', (req, res) => {
    const dados = lerDados();
    const problema = dados.find(
        item => item.id === Number(req.params.id)
    );

    if (!problema) {
        return res.status(404).json({ mensagem: 'Problema não encontrado.' });
    }

    if (problema.status !== 'ativo') {
        return res.status(400).json({ mensagem: 'Este problema já foi solucionado.' });
    }

    problema.votos = (problema.votos || 0) + 1;
    salvarDados(dados);

    res.json({ mensagem: 'Voto registrado!', votos: problema.votos });
});

// DELETE - excluir
app.delete('/problemas/:id', (req, res) => {
    const dados = lerDados();
    const novosDados = dados.filter(
        item => item.id !== Number(req.params.id)
    );

    if (dados.length === novosDados.length) {
        return res.status(404).json({ mensagem: 'Problema não encontrado.' });
    }

    salvarDados(novosDados);
    res.json({ mensagem: 'Problema excluído com sucesso!' });
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
