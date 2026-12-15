// Dados de referência do Caçapava Resolve

export const CITY = {
  name: "Caçapava",
  state: "SP",
  tagline: "Sua cidade, sua voz.",
};

export const CATEGORIES = [
  { id: "iluminacao", name: "Iluminação", emoji: "💡", color: "#e0a400" },
  { id: "asfalto", name: "Buracos e asfalto", emoji: "🕳️", color: "#d9622f" },
  { id: "saneamento", name: "Saneamento", emoji: "💧", color: "#2b8fd8" },
  { id: "lixo", name: "Coleta de lixo", emoji: "🗑️", color: "#6f8a37" },
  { id: "seguranca", name: "Segurança", emoji: "🛡️", color: "#4d5bd6" },
  { id: "saude", name: "Saúde", emoji: "🏥", color: "#d94f70" },
  { id: "educacao", name: "Educação", emoji: "🏫", color: "#8a5bd6" },
  { id: "ambiente", name: "Meio ambiente", emoji: "🌳", color: "#2f9b63" },
  { id: "transporte", name: "Transporte", emoji: "🚌", color: "#b3771b" },
  { id: "outros", name: "Outros", emoji: "📌", color: "#6f7b84" },
];

export const NEIGHBORHOODS = [
  "Área Rural de Caçapava",
  "Bairro da Germana",
  "Bairro da Serrinha",
  "Bairro do Grama",
  "Bairro do Paiol",
  "Bairro dos Pires",
  "Boa Esperança",
  "Boa Vista",
  "Borda da Mata",
  "Caçapava Velha",
  "Centro",
  "Centro Empresarial Industrial e Comercial de Caçapava",
  "Chácara Bela Vista",
  "Chácara Germana",
  "Chácara Ipês",
  "Chácara Itamarati",
  "Chácara Marambaia",
  "Chácara Recanto Itamarati II",
  "Chácara Recreio Taquaral",
  "Chácara Santa Cecília",
  "Chácara Santa Rosa",
  "Chácara Santo Antônio",
  "Chácara São Joaquim",
  "Chácara São Judas Tadeu",
  "Chácara São Miguel",
  "Chácaras Encosta de São Carlos",
  "Chácaras Nogueira",
  "Chácaras Primavera",
  "Chácaras Santa Rita",
  "Condomínio Bellavitta",
  "Condomínio Bom Jesus",
  "Condomínio Lago Azul",
  "Condomínio Residencial Bela Vista",
  "Condomínio Residencial Ecopark Bourbon",
  "Condomínio Terras de Santa Mariana",
  "Condomínio Terras do Vale",
  "Guadalupe",
  "Guamirim",
  "Jardim Amália",
  "Jardim América",
  "Jardim Caçapava",
  "Jardim Campo Grande",
  "Jardim Jequitibá",
  "Jardim Julieta",
  "Jardim Maria Cândida",
  "Jardim Palmeiras",
  "Jardim Panorama",
  "Jardim Primavera",
  "Jardim Rafael",
  "Jardim São José",
  "Loteamento Centro Empresarial Aeroespacial",
  "Loteamento Jomabe II",
  "Loteamento Jorge Abib",
  "Loteamento Parque do Museu",
  "Loteamento Pedro Rizzo I",
  "Loteamento Pedro Rizzo II",
  "Loteamento Pinus de Iriguassu",
  "Loteamento Pinus de Iriguassu II",
  "Loteamento Real Park",
  "Padre Marcelo",
  "Parque Maria Elisa",
  "Parque Residencial Alvorada",
  "Parque Residencial Eldorado",
  "Parque Residencial Maria Elmira",
  "Parque Residencial Nova Caçapava",
  "Parque Residencial Santo André",
  "Perinho",
  "Piedade",
  "Portal Mantiqueira",
  "Pousada Bandeirantes",
  "Pouso Frio",
  "Quinta Samambaia",
  "Recanto do Sol",
  "Recanto dos Camargos",
  "Recanto dos Pereiras",
  "Residencial Aldeias da Serra",
  "Residencial Alta Vista 1",
  "Residencial Alta Vista 2",
  "Residencial Alto da Borda",
  "Residencial Borda do Campo",
  "Residencial Colinas",
  "Residencial Esperança",
  "Residencial Jequitibá",
  "Residencial Nancy",
  "Residencial Santa Helena",
  "Rio Comprido",
  "Roseirinha",
  "Santa Luzia",
  "Santa Luzia II",
  "Santa Mônica",
  "São João da Boa Vista",
  "São Leopoldo",
  "Sapé",
  "Sapé I",
  "Sapé II",
  "Sítio Adriana",
  "Sítio Portal Vila Rica",
  "Sítio Santa Eufrosina",
  "Sítios de Recreio Mantiqueira",
  "Tataúba",
  "Tijuco Preto",
  "Vera Cruz",
  "Vila André Martins",
  "Vila Antônio Augusto Luiz",
  "Vila Bandeirantes",
  "Vila Bela Vista",
  "Vila Favorino",
  "Vila Galvão",
  "Vila Henrique",
  "Vila Independência",
  "Vila Jardim Ipiranga",
  "Vila Matias",
  "Vila Medeiros",
  "Vila Menino Jesus",
  "Vila Naly",
  "Vila Nossa Senhora das Graças",
  "Vila Pantaleão",
  "Vila Paraíba",
  "Vila Paraíso",
  "Vila Pascoal",
  "Vila Prado",
  "Vila Prudente",
  "Vila Quirino",
  "Vila Resende",
  "Vila Salgueiro",
  "Vila Santa Isabel",
  "Vila Santos",
  "Vila São João",
  "Vila Velha",
  "Village das Flores",
].sort((a, b) => a.localeCompare(b, "pt-BR"));

export const STATUS = {
  aberto: { label: "Aberto", tone: "open", icon: "•" },
  analise: { label: "Em análise", tone: "progress", icon: "◔" },
  resolvido: { label: "Resolvido", tone: "done", icon: "✓" },
};

export const categoryById = (id) =>
  CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

/* ---------- Fotos ilustrativas para o conteúdo de demonstração ---------- */

const svgPhoto = (emoji, label, a, b) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/>
      <stop offset="1" stop-color="${b}"/>
    </linearGradient>
    <radialGradient id="v" cx="0.5" cy="0.42" r="0.75">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.42"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#g)"/>
  <circle cx="960" cy="140" r="210" fill="#ffffff" opacity="0.12"/>
  <circle cx="180" cy="600" r="260" fill="#ffffff" opacity="0.08"/>
  <rect x="0" y="0" width="1200" height="675" fill="url(#v)"/>
  <text x="600" y="330" font-size="190" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <text x="600" y="520" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700"
    fill="#ffffff" opacity="0.92" text-anchor="middle">${label}</text>
  <text x="600" y="566" font-family="Segoe UI, Arial, sans-serif" font-size="22" letter-spacing="6"
    fill="#ffffff" opacity="0.62" text-anchor="middle">CAÇAPAVA · SP</text>
</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};

const hoursAgo = (h) => Date.now() - h * 60 * 60 * 1000;
const daysAgo = (d) => hoursAgo(d * 24);

export function buildSeedPosts() {
  const p = (
    id,
    title,
    description,
    category,
    neighborhood,
    address,
    status,
    createdAt,
    supports,
    comments,
    media,
    author
  ) => ({
    id,
    title,
    description,
    category,
    neighborhood,
    address,
    status,
    createdAt,
    supports,
    comments,
    media,
    author,
    official: false,
    liked: false,
  });

  return [
    p(
      "seed-1",
      "Buraco na Av. Brasil está danificando carros",
      "O buraco fica bem no meio da pista, na altura do número 640, sentido centro. Já tive dois pneus furados esta semana e vi uma moto quase cair. Precisa de sinalização urgente antes que aconteça algo pior.",
      "asfalto",
      "Vila Menino Jesus",
      "Av. Brasil, 640 — sentido Centro",
      "aberto",
      hoursAgo(5),
      84,
      [
        { id: "c1", author: "Marina Souza", text: "Passei por ali hoje e o buraco aumentou depois da chuva. Está bem perigoso.", createdAt: hoursAgo(3) },
        { id: "c2", author: "Seu Antônio", text: "Meu filho também estourou o pneu ontem à noite. A rua está sem iluminação ali.", createdAt: hoursAgo(2) },
      ],
      [{ type: "image", src: svgPhoto("🕳️", "Av. Brasil · Vila Menino Jesus", "#8a6b4f", "#3d332b") }],
      "Carlos Mendes"
    ),
    p(
      "seed-2",
      "Poste apagado há duas semanas na Rua José de Almeida",
      "A rua inteira fica muito escura a partir das 19h. Moradores evitam sair de casa e já houve tentativa de assalto perto do ponto de ônibus. Pedimos a substituição da lâmpada com urgência.",
      "iluminacao",
      "Centro",
      "Rua José de Almeida, próximo ao nº 210",
      "analise",
      daysAgo(3),
      57,
      [
        { id: "c3", author: "Prefeitura de Caçapava", text: "Registro recebido e encaminhado à Secretaria de Serviços Municipais. A equipe de iluminação está com a ordem de serviço aberta para esta semana.", createdAt: daysAgo(2), official: true },
        { id: "c4", author: "Juliana Prado", text: "Obrigada pelo retorno! Vou acompanhar por aqui.", createdAt: daysAgo(2) },
      ],
      [{ type: "image", src: svgPhoto("💡", "Rua José de Almeida · Centro", "#1b2a33", "#0a1014") }],
      "Juliana Prado"
    ),
    p(
      "seed-3",
      "Descarte irregular de entulho na praça do Jardim Panorama",
      "Há semanas alguém está jogando restos de construção no canto da praça, ao lado do parquinho. As crianças brincam no local e apareceu até escorpião. Precisamos de limpeza e fiscalização.",
      "ambiente",
      "Jardim Panorama",
      "Praça do Jardim Panorama — ao lado do parquinho",
      "aberto",
      daysAgo(1),
      39,
      [
        { id: "c5", author: "Rafael Lima", text: "Moro em frente. O caminhão descarrega sempre de madrugada, por volta das 2h.", createdAt: hoursAgo(20) },
      ],
      [{ type: "image", src: svgPhoto("🧱", "Praça do Jardim Panorama", "#6b7a4a", "#2c3520") }],
      "Patrícia Nunes"
    ),
    p(
      "seed-4",
      "Bueiro entupido causava alagamento na Rua das Acácias",
      "Toda vez que chovia, a água invadia três casas. Fizemos o registro no aplicativo, a equipe veio na terça-feira e fez a desobstrução e a limpeza completa. Já passou uma chuva forte e não alagou mais. Obrigada!",
      "saneamento",
      "Jardim Primavera",
      "Rua das Acácias, 88",
      "resolvido",
      daysAgo(9),
      121,
      [
        { id: "c6", author: "Prefeitura de Caçapava", text: "Serviço concluído pela equipe de drenagem. Protocolo nº 2026/0418. Permanecemos à disposição.", createdAt: daysAgo(6), official: true },
        { id: "c7", author: "Dona Lúcia", text: "Confirmo! Aqui na esquina não alagou mais. Muito obrigada à equipe.", createdAt: daysAgo(5) },
      ],
      [{ type: "image", src: svgPhoto("💧", "Rua das Acácias · Jardim Primavera", "#2f6f8f", "#12303f") }],
      "Fernanda Alves"
    ),
    p(
      "seed-5",
      "Faixa de pedestres apagada em frente à escola",
      "A faixa em frente à Escola Municipal está praticamente invisível. No horário de entrada e saída há muitos carros em alta velocidade. As crianças atravessam correndo. Precisa de repintura e, se possível, de um guarda ou lombada.",
      "transporte",
      "Vila Santa Isabel",
      "Rua da Escola, 45 — entrada principal",
      "analise",
      daysAgo(4),
      76,
      [
        { id: "c8", author: "Professora Ana", text: "Todos os dias passo por um aperto com os alunos. Uma solução simples resolveria muita coisa.", createdAt: daysAgo(3) },
        { id: "c9", author: "Prefeitura de Caçapava", text: "Solicitação encaminhada para a Secretaria de Mobilidade. A pintura está prevista no cronograma de sinalização do mês.", createdAt: daysAgo(1), official: true },
      ],
      [{ type: "image", src: svgPhoto("🚸", "Rua da Escola · Vila Santa Isabel", "#8f7a3a", "#3a3117") }],
      "Ana Beatriz"
    ),
    p(
      "seed-6",
      "UBS do Jardim América precisa de mais médicos",
      "Estive na unidade às 6h da manhã e já havia mais de 30 pessoas na fila. Só um clínico atende e as consultas acabam antes do meio-dia. Quem trabalha não consegue atendimento.",
      "saude",
      "Jardim América",
      "UBS Jardim América",
      "aberto",
      daysAgo(2),
      64,
      [
        { id: "c10", author: "Roberto Dias", text: "Mesma situação na última segunda. Cheguei 6h30 e não consegui ficha.", createdAt: daysAgo(1) },
      ],
      [{ type: "image", src: svgPhoto("🏥", "UBS Jardim América", "#7a5468", "#2c1d26") }],
      "Roberto Dias"
    ),
    p(
      "seed-7",
      "Iluminação do campinho do Pouso Frio foi restaurada",
      "O campinho ficava sem luz há meses e o pessoal parou de jogar à noite. Abri a reclamação aqui, a prefeitura trocou dois refletores e agora o projeto social voltou a funcionar. Registro resolvido!",
      "iluminacao",
      "Pouso Frio",
      "Campo do Pouso Frio",
      "resolvido",
      daysAgo(14),
      93,
      [
        { id: "c11", author: "Prefeitura de Caçapava", text: "Trabalho concluído com a instalação de dois refletores de LED. Bom esporte a todos!", createdAt: daysAgo(11), official: true },
        { id: "c12", author: "Diego Ferreira", text: "O campinho voltou a viver! Valeu a todo mundo que apoiou o pedido.", createdAt: daysAgo(10) },
      ],
      [{ type: "image", src: svgPhoto("⚽", "Campo do Pouso Frio", "#3f7a4f", "#132a1a") }],
      "Diego Ferreira"
    ),
    p(
      "seed-8",
      "Coleta de lixo passou a ser uma vez por semana no Rio Comprido",
      "Antes o caminhão passava às terças e sextas. Agora está passando só na sexta e o lixo fica acumulado na calçada, atraindo animais. Várias ruas do bairro estão na mesma situação.",
      "lixo",
      "Rio Comprido",
      "Rua do Ribeirão, próximo à ponte",
      "aberto",
      daysAgo(6),
      48,
      [
        { id: "c13", author: "Sandra Reis", text: "Aqui na Rua das Palmeiras também. Já está aparecendo urubu no terreno.", createdAt: daysAgo(4) },
        { id: "c14", author: "Prefeitura de Caçapava", text: "Vamos verificar o cronograma da região e retornar por aqui. Pedimos que mantenham o lixo acondicionado até a passagem.", createdAt: daysAgo(2), official: true },
      ],
      [{ type: "image", src: svgPhoto("🗑️", "Rio Comprido", "#5f6b42", "#22281a") }],
      "Sandra Reis"
    ),
  ];
}
