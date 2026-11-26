import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {adminNavigation,groupForSection} from '../frontend/src/pages/adminNavigation.js';
const groups = role => Object.fromEntries(adminNavigation(role).map(g=>[g.id,g.items.map(i=>i.id)]));
test('admin tem todos os acessos, agrupados sem duplicação',()=>{
 assert.deepEqual(groups('admin'),{inicio:['materias','curso','matriz','docentes','infraestrutura','galeria'],comunidade:['eventos','salas','acervo'],pessoas:['alunos','usuarios']});
 const ids=Object.values(groups('admin')).flat();assert.equal(ids.length,new Set(ids).size);
});
test('coordenação não ganha acesso ao diretório restrito ao admin',()=>{
 assert.deepEqual(groups('coordinator'),{inicio:['materias','curso','matriz','docentes','infraestrutura','galeria'],comunidade:['eventos','salas','acervo']});
});
test('professor e servidor mantêm apenas suas ferramentas anteriores',()=>{
 assert.deepEqual(groups('teacher'),{inicio:['materias']});assert.deepEqual(groups('staff'),{comunidade:['salas','acervo']});
});
test('estudantes e visitantes não recebem grupos administrativos',()=>{
 for(const r of ['student','pending',undefined,null])assert.deepEqual(adminNavigation(r),[]);
});
test('grupo ativo acompanha a seção e atalhos',()=>{
 assert.equal(groupForSection('admin','materias'),'inicio');assert.equal(groupForSection('admin','eventos'),'comunidade');assert.equal(groupForSection('admin','alunos'),'pessoas');assert.equal(groupForSection('admin','painel'),null);assert.equal(groupForSection('teacher','eventos'),null);
});
test('navegação expansível tem aria-expanded, controles e seleção',()=>{
 const s=readFileSync(new URL('../frontend/src/components/AdminNavigation.jsx',import.meta.url),'utf8');
 assert.match(s,/aria-expanded=\{isOpen\}/);assert.match(s,/hidden=\{!isOpen\}/);assert.match(s,/aria-controls=\{controls\}/);assert.match(s,/onSelect\(item.id\)/);
});
