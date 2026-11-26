// Navegação do painel: as permissões espelham os controles de cada módulo.
// As regras efetivas de acesso continuam no backend e no Supabase.
const PUBLISHERS = ['admin', 'coordinator'];
const OPERATORS = ['admin', 'coordinator', 'staff'];
const EDITORS = ['admin', 'coordinator', 'teacher'];

export function adminNavigation(role) {
  const canPublish = PUBLISHERS.includes(role);
  const canOperate = OPERATORS.includes(role);
  const groups = [
    { id: 'inicio', label: 'Início', items: [
      ...(EDITORS.includes(role) ? [{ id: 'materias', label: 'Notícias' }] : []),
      ...(canPublish ? [
        { id: 'curso', label: 'Apresentação' },
        { id: 'matriz', label: 'Matriz curricular' },
        { id: 'docentes', label: 'Docentes' },
        { id: 'infraestrutura', label: 'Infraestrutura' },
        { id: 'galeria', label: 'Galeria' },
      ] : []),
    ] },
    { id: 'comunidade', label: 'Comunidade', items: [
      ...(canPublish ? [{ id: 'eventos', label: 'Agenda de eventos' }] : []),
      ...(canOperate ? [
        { id: 'salas', label: 'Salas e reservas' },
        { id: 'acervo', label: 'Acervo e empréstimos' },
      ] : []),
    ] },
    { id: 'pessoas', label: 'Pessoas', items: role === 'admin' ? [
      { id: 'alunos', label: 'Alunos' },
      { id: 'usuarios', label: 'Usuários e permissões' },
    ] : [] },
  ];
  return groups.filter(group => group.items.length > 0);
}

export function groupForSection(role, section) {
  return adminNavigation(role).find(group => group.items.some(item => item.id === section))?.id ?? null;
}
