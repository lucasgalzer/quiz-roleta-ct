'use strict';
(function(){
  const THEMES = [
    { id:'historia',  label:'História',            color:'#ef5350', icon:'📚' },
    { id:'estrutura', label:'Estrutura',           color:'#42a5f5', icon:'🏫' },
    { id:'cursos',    label:'Cursos Técnicos',     color:'#ffa726', icon:'💡' },
    { id:'esportes',  label:'Esportes',            color:'#66bb6a', icon:'⚽' },
    { id:'idiomas',   label:'Idiomas & Cultura',   color:'#ab47bc', icon:'🌍' },
    { id:'eventos',   label:'Eventos & Conquistas',color:'#26c6da', icon:'🏆' },
  ];

  const DEFAULT_QUESTIONS = [
    {id:'h1',theme:'historia', q:'Em que ano foi fundada a Fundação Agrícola Teutônia (FAT)?',opts:['1948','1950','1952','1960'],correct:2,diff:1,active:true,explain:'A FAT foi fundada em 12 de julho de 1952.'},
    {id:'h2',theme:'historia', q:'Qual era o nome da escola quando iniciou as aulas em 1953?',opts:['Colégio Teutônia','Escola Agrícola Teutônia','Escola Técnica Rural','Instituto Teutônia'],correct:1,diff:1,active:true,explain:'Em 1953 iniciaram as aulas da Escola Agrícola Teutônia.'},
    {id:'h3',theme:'historia', q:'Quantos alunos tinha a primeira turma, em 1953?',opts:['12','24','36','50'],correct:1,diff:2,active:true,explain:'A primeira turma tinha 24 alunos no prédio da antiga subprefeitura.'},
    {id:'h4',theme:'historia', q:'Em que ano a escola passou a se chamar Colégio Teutônia?',opts:['1995','1998','2000','2003'],correct:2,diff:2,active:true,explain:'No ano 2000 a denominação foi alterada para Colégio Teutônia.'},
    {id:'h5',theme:'historia', q:'Quem redigiu o memorial de 1952 que justificou a criação da escola?',opts:['Jonas Rückert','Mauro Nüske','Asido Dreyer','Lenir Klein'],correct:2,diff:3,active:true,explain:'Asido Dreyer redigiu o memorial em 15 de abril de 1952.'},
    {id:'h6',theme:'historia', q:'Qual autoridade esteve presente na inauguração em setembro de 1960?',opts:['Getúlio Vargas','João Goulart','Jânio Quadros','Juscelino Kubitschek'],correct:1,diff:3,active:true,explain:'O Vice-presidente João Goulart e o Gov. Leonel Brizola estiveram presentes.'},
    {id:'e1',theme:'estrutura',q:'Qual é a área total do Colégio Teutônia?',opts:['20.000 m²','50.000 m²','80.000 m²','120.000 m²'],correct:2,diff:2,active:true,explain:'A infraestrutura do CT ocupa 80.000 m².'},
    {id:'e2',theme:'estrutura',q:'Qual sala tecnológica foi inaugurada no CT em 2018?',opts:['Sala Microsoft','Sala Google','Sala Apple','Sala Totvs'],correct:1,diff:1,active:true,explain:'A Sala Google foi inaugurada em 2018.'},
    {id:'e3',theme:'estrutura',q:'Qual projeto de leitura digital foi implantado no CT?',opts:['Biblioteca Virtual','Elefante Letrado','Leitura Digital','Kindle Escolar'],correct:1,diff:2,active:true,explain:'O Projeto Elefante Letrado incorporou estantes de leituras digitais.'},
    {id:'e4',theme:'estrutura',q:'Qual é o endereço do Colégio Teutônia?',opts:['Rua Asido Dreyer, 154','Av. Teutônia, 200','Rua FAT, 100','Rua Languiru, 50'],correct:0,diff:1,active:true,explain:'CT: Rua Asido Dreyer, 154 — Teutônia, RS.'},
    {id:'e5',theme:'estrutura',q:'Qual destes NÃO faz parte da estrutura do CT?',opts:['Auditório Central','Pista Atlética','Estádio de Futebol','Brinquedoteca'],correct:2,diff:2,active:true,explain:'O CT não possui estádio de futebol.'},
    {id:'e6',theme:'estrutura',q:'Em que ano foram inauguradas novas instalações na granja da FAT?',opts:['2018','2020','2022','2024'],correct:2,diff:3,active:true,explain:'Em dezembro de 2022 foram inauguradas as novas instalações na granja.'},
    {id:'c1',theme:'cursos',   q:'Qual foi o primeiro curso técnico do CT?',opts:['Administração','Eletrotécnica','Agropecuária','Informática'],correct:2,diff:1,active:true,explain:'Em 2001 iniciou o Técnico em Agropecuária, no turno noturno.'},
    {id:'c2',theme:'cursos',   q:'Em 2002, o CT foi pioneiro no RS com qual curso técnico?',opts:['Eletromecânica','Meio Ambiente','Serviços Jurídicos','Gestão'],correct:1,diff:2,active:true,explain:'O Técnico em Meio Ambiente (2002) foi pioneiro no RS.'},
    {id:'c3',theme:'cursos',   q:'Quais são os 4 cursos técnicos atuais do CT?',opts:['Agropecuária, Administração, Eletromecânica e Eletrotécnica','Informática, Administração, Enfermagem e Agropecuária','Agropecuária, Contabilidade, Eletrotécnica e Direito','Robótica, Administração, Eletromecânica e Agronomia'],correct:0,diff:2,active:true,explain:'Os 4 cursos: Agropecuária, Administração, Eletromecânica e Eletrotécnica.'},
    {id:'c4',theme:'cursos',   q:'Quais produtos a FAT produz e comercializa?',opts:['Soja, milho e café','Leite, feno e grãos','Hortaliças, ovos e mel','Frutas, queijo e manteiga'],correct:1,diff:2,active:true,explain:'A FAT produz leite, feno e grãos.'},
    {id:'c5',theme:'cursos',   q:'Em que turno iniciou o Técnico em Agropecuária em 2001?',opts:['Matutino','Vespertino','Noturno','Integral'],correct:2,diff:1,active:true,explain:'A primeira turma foi no turno noturno.'},
    {id:'c6',theme:'cursos',   q:'Com quem o CT criou o Centro de Treinamento em Eletricidade (2006)?',opts:['Sicredi e Prefeitura','Cooperativas de Eletrificação e FECOEGRS','SENAI e SEBRAE','Goethe-Institut e Languiru'],correct:1,diff:3,active:true,explain:'Parceria com Cooperativas de Eletrificação da Metade Sul e FECOEGRS.'},
    {id:'s1',theme:'esportes', q:'Desde quando o CT mantém projeto de atletismo?',opts:['1980','1990','1994','2001'],correct:2,diff:2,active:true,explain:'O projeto iniciou em 1994 com o prof. Laudenor Brune.'},
    {id:'s2',theme:'esportes', q:'Qual cooperativa parceira custeia o atletismo do CT?',opts:['Sicredi','Cooperativa Languiru','Certel','Cotrijal'],correct:1,diff:1,active:true,explain:'A Cooperativa Languiru custeia transporte, inscrições e materiais.'},
    {id:'s3',theme:'esportes', q:'Quantos alunos participam do projeto de atletismo?',opts:['Mais de 30','Mais de 50','Mais de 70','Mais de 100'],correct:2,diff:2,active:true,explain:'Mais de 70 alunos participam a partir do 4º ano do EF.'},
    {id:'s4',theme:'esportes', q:'Em quais dias ocorrem os treinos de atletismo?',opts:['Terça, quinta e sexta','Segunda, terça e quarta','Segunda, quarta e quinta','Terça, quarta e sexta'],correct:2,diff:3,active:true,explain:'Treinos às segundas, quartas e quintas-feiras.'},
    {id:'s5',theme:'esportes', q:'A partir de qual ano escolar os alunos entram no atletismo?',opts:['1º EF','3º EF','4º EF','6º EF'],correct:2,diff:1,active:true,explain:'A partir do 4º Ano do Ensino Fundamental.'},
    {id:'s6',theme:'esportes', q:'Em quantas competições o CT participa em média ao ano?',opts:['5 a 10','10 a 15','25 a 30','40 a 50'],correct:2,diff:3,active:true,explain:'Média de 25 a 30 competições ao ano (troféus regionais FAERGS).'},
    {id:'i1',theme:'idiomas',  q:'Quais idiomas estrangeiros o CT oferece?',opts:['Inglês e Espanhol','Inglês e Alemão','Alemão e Francês','Inglês e Mandarim'],correct:1,diff:1,active:true,explain:'O CT oferece Inglês e Alemão.'},
    {id:'i2',theme:'idiomas',  q:'O CT integra qual rede internacional de incentivo ao Alemão?',opts:['Rede Goethe','Rede PASCH','Rede DAS','Rede DAAD'],correct:1,diff:2,active:true,explain:'O CT integra a rede PASCH (Escolas parceiras para o futuro).'},
    {id:'i3',theme:'idiomas',  q:'Em qual certificação de Alemão os alunos podem se diplomar?',opts:['DELE','DALF','Deutsches Sprachdiplom A2/B1','TestDaF'],correct:2,diff:3,active:true,explain:'Alunos recebem o Deutsches Sprachdiplom (A2/B1).'},
    {id:'i4',theme:'idiomas',  q:'Qual evento anual celebra a Língua e Cultura Alemã no CT?',opts:['Festa da Cultura Alemã','Semana da Língua Alemã','Festival Germânico','Oktoberfest Escolar'],correct:1,diff:1,active:true,explain:'A Semana da Língua Alemã é promovida pelas Embaixadas de países de língua alemã.'},
    {id:'i5',theme:'idiomas',  q:'Qual instituição é parceira do CT no incentivo ao Alemão?',opts:['Goethe-Institut','Instituto Cervantes','British Council','Alliance Française'],correct:0,diff:2,active:true,explain:'O Goethe-Institut apoia o PASCH e o Studienbrücke no CT.'},
    {id:'i6',theme:'idiomas',  q:'Em que ano o CT iniciou Educação Bilíngue para a Ed. Infantil?',opts:['2018','2020','2022','2024'],correct:2,diff:3,active:true,explain:'Em 2022 o CT iniciou a Educação Bilíngue para a Educação Infantil.'},
    {id:'v1',theme:'eventos',  q:'Em qual competição nacional o CT se tornou campeão?',opts:['ONASE','OBFEP','OBMEP','FEBRACE'],correct:0,diff:2,active:true,explain:'A ONASE é citada como competição nacional conquistada pelo CT.'},
    {id:'v2',theme:'eventos',  q:'O Conjunto Instrumental do CT realizou turnês para qual continente?',opts:['América do Norte','Ásia','Europa','África'],correct:2,diff:1,active:true,explain:'Duas turnês do Conjunto Instrumental do CT para a Europa.'},
    {id:'v3',theme:'eventos',  q:'Como se chama o evento social anual de celebração do CT?',opts:['Baile do CT','Jantar-Baile do Colégio Teutônia','Festa Julina','Gala CT'],correct:1,diff:1,active:true,explain:'O Jantar-Baile ocorre anualmente; em 2024 teve caráter solidário.'},
    {id:'v4',theme:'eventos',  q:'Qual evento reúne trabalhos do Berçário ao Ensino Médio?',opts:['Feira de Ciências','Mostra Científica','Simpósio Teutônia','Expo CT'],correct:1,diff:2,active:true,explain:'A Mostra Científica reúne mais de 70 trabalhos de pesquisa.'},
    {id:'v5',theme:'eventos',  q:'Qual é a entidade mantenedora do Colégio Teutônia?',opts:['Prefeitura de Teutônia','Igreja IECLB','Fundação Agrícola Teutônia (FAT)','Cooperativa Languiru'],correct:2,diff:1,active:true,explain:'A FAT é mantenedora do CT desde 1952.'},
    {id:'v6',theme:'eventos',  q:'Qual rede de ensino o CT integra, ligada à Igreja Luterana?',opts:['Rede Adventista','Rede Sinodal de Educação','Rede La Salle','Rede Marista'],correct:1,diff:3,active:true,explain:'O CT integra a Rede Sinodal de Educação (IECLB).'},
  ];

  const PLAYER_COLORS = ['#ef5350','#42a5f5','#ffa726','#ab47bc','#26c6da','#66bb6a','#ec407a','#5c6bc0'];

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.data = { THEMES, DEFAULT_QUESTIONS, PLAYER_COLORS };
})();
