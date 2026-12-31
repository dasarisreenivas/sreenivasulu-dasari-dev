import { siJavascript } from 'simple-icons';
import { Server, Cable, BrainCircuit, Network, Languages, Layers, Scan, ScatterChart } from 'lucide-react';

export const rails = [
  { label: 'Frontend development', speed: 55, items: [
    ['React JS','react','#61dafb'], ['JavaScript',siJavascript], ['HTML5','html-5','#f16529'],
    ['CSS3','css-3','#309eea']
  ] },
  { label: 'Backend and database', speed: 65, items: [
    ['Java','java','#ed8537'], ['J2EE','java','#49adf2'], ['Servlets',Server,'#8fbaff'],
    ['Hibernate','hibernate','#bcae79'], ['MySQL','mysql-icon','#efa642'],
    ['REST APIs',Cable,'#93e8bf']
  ] },
  { label: 'Artificial intelligence and machine learning', speed: 50, items: [
    ['Python','python','#ffcf45'], ['Machine Learning',BrainCircuit,'#c5afff'],
    ['Deep Learning',Network,'#91d5ff'], ['Natural Language Processing',Languages,'#bfe98b'],
    ['DeBERTa',Layers,'#dfafff'], ['VGG16',Scan,'#ffba93'], ['SVM',ScatterChart,'#8be4cf']
  ] },
  { label: 'Development tools', speed: 60, items: [
    ['Git','git-icon','#f05033'], ['GitHub','github-icon','#fff'],
    ['VS Code','visual-studio-code','#25a7ef'], ['Eclipse','eclipse-icon','#f7941e'],
    ['Google Colab','googlecolab','#ffab00']
  ] }
];
