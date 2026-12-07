import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, GraduationCap, Users, ClipboardList, Award, LogOut, Plus, Search, Download, CheckCircle2, XCircle, BookOpen, LayoutDashboard, Settings, ArrowRight, FileCheck2, AlertCircle } from "lucide-react";

const seedTrainings = [
  { id:"cap-001", title:"Uso correcto de equipos de protección personal", duration:2, description:"Selección, inspección, uso y cuidado de los EPP.", active:true,
    questions:[
      {q:"¿Qué se debe hacer antes de utilizar un EPP?",a:["Usarlo sin revisarlo","Verificar su estado y que sea adecuado al riesgo","Compartirlo sin comprobar su ajuste","Modificarlo para mayor comodidad"],correct:1},
      {q:"¿Quién debe utilizar los EPP asignados?",a:["Solo el supervisor","Cualquier persona que los encuentre","El trabajador expuesto al riesgo, según el procedimiento","Nadie si el trabajo es corto"],correct:2},
      {q:"Si un EPP está deteriorado, corresponde:",a:["Continuar utilizándolo","Repararlo con cualquier material","Retirarlo e informar para su reemplazo","Guardarlo para después"],correct:2},
      {q:"El EPP reemplaza los controles de ingeniería:",a:["Siempre","Nunca; es una medida complementaria dentro de la jerarquía de controles","Solo en talleres","Cuando el trabajador tiene experiencia"],correct:1},
      {q:"La selección del EPP debe basarse en:",a:["El color del uniforme","La preferencia personal","La evaluación del riesgo y las especificaciones del equipo","El precio"],correct:2},
      {q:"Luego de usar un EPP reutilizable se debe:",a:["Dejarlo en cualquier lugar","Limpiarlo, inspeccionarlo y almacenarlo según instrucciones","Prestarlo sin revisar","Desecharlo siempre"],correct:1},
      {q:"¿Qué hacer si el EPP no brinda ajuste adecuado?",a:["Usarlo de todas maneras","Ajustarlo con elementos improvisados","Solicitar la talla o modelo adecuado e informar","Retirarle partes"],correct:2},
      {q:"La capacitación sobre EPP debe incluir:",a:["Solo la entrega","Uso, limitaciones, mantenimiento y almacenamiento","Únicamente la marca","Solo la firma de asistencia"],correct:1},
      {q:"¿Cuándo se debe reportar un EPP defectuoso?",a:["Al finalizar el año","Cuando ocurra un accidente","Inmediatamente al identificar la condición","No es necesario"],correct:2},
      {q:"El uso de EPP en el trabajo es:",a:["Opcional si hay apuro","Una responsabilidad compartida según las funciones y procedimientos","Solo responsabilidad del visitante","Necesario únicamente en inspecciones"],correct:1}
    ]},
  { id:"cap-002", title:"Ergonomía y manipulación manual de cargas", duration:1, description:"Posturas, pausas activas y manipulación segura de cargas.", active:true, questions:[] },
  { id:"cap-003", title:"Prevención y respuesta ante incendios", duration:2, description:"Prevención, alarma, evacuación y uso seguro de extintores.", active:true, questions:[] }
];
const STORE = "pana-sst-demo-v1";
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
const save = (v) => localStorage.setItem(STORE, JSON.stringify(v));
const initials = (s="") => s.split(" ").filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();

export default function App(){
  const [db,setDb] = useState(()=>({trainings:seedTrainings,workers:[],attempts:[],certificates:[],...load()}));
  const [role,setRole] = useState("worker");
  const [page,setPage] = useState("home");
  const [worker,setWorker] = useState({dni:"",name:"",site:"",position:""});
  const [selected,setSelected] = useState(null);
  const [answers,setAnswers] = useState({});
  const [result,setResult] = useState(null);
  const [filter,setFilter] = useState("");
  const [newTraining,setNewTraining] = useState({title:"",duration:2,description:""});
  const [notice,setNotice] = useState("");
  const [verifyCode,setVerifyCode] = useState("");
  const update = (patch) => setDb(old=>{const next={...old,...patch};save(next);return next;});
  const activeTrainings = db.trainings.filter(t=>t.active);
  const attemptsFor = (dni,trainingId) => db.attempts.filter(a=>a.dni===dni && a.trainingId===trainingId);
  const currentTraining = db.trainings.find(t=>t.id===selected);
  const questions = currentTraining?.questions || [];
  const score = useMemo(()=>questions.reduce((n,q,i)=>n+(Number(answers[i])===q.correct?1:0),0),[questions,answers]);
  const passed = score >= Math.ceil(questions.length*.7);
  const go = p => {setPage(p);setNotice("");};
  const startAssessment = id => {
    if(!worker.dni.trim() || !worker.name.trim() || !worker.site.trim()){setNotice("Completa DNI, nombres y sede para continuar.");return;}
    const t=db.trainings.find(x=>x.id===id);
    if(!t?.questions?.length){setNotice("Esta capacitación todavía no tiene un banco de preguntas publicado.");return;}
    if(attemptsFor(worker.dni,id).length>=2){setNotice("Ya utilizaste los 2 intentos permitidos para esta capacitación.");return;}
    setSelected(id);setAnswers({});setResult(null);go("assessment");
  };
  const submitAssessment = () => {
    if(Object.keys(answers).length!==questions.length){setNotice("Responde todas las preguntas antes de enviar.");return;}
    const correct=score, total=questions.length, pct=Math.round(correct/total*100);
    const attempt={id:crypto.randomUUID(),dni:worker.dni,name:worker.name,site:worker.site,position:worker.position,trainingId:selected,trainingTitle:currentTraining.title,correct,total,score:Math.round(correct/total*20*10)/10,percent:pct,passed:pct>=70,date:new Date().toISOString()};
    const attempts=[...db.attempts,attempt];
    let certificates=db.certificates;
    if(attempt.passed){
      const code=`PANA-SST-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
      certificates=[...certificates,{id:crypto.randomUUID(),code,attemptId:attempt.id,dni:worker.dni,name:worker.name,site:worker.site,trainingId:selected,trainingTitle:currentTraining.title,duration:currentTraining.duration,score:attempt.score,date:attempt.date,status:"Vigente"}];
    }
    update({attempts,certificates,workers:db.workers.some(w=>w.dni===worker.dni)?db.workers:[...db.workers,{...worker}]});
    setResult({attempt,certificate:certificates.find(c=>c.attemptId===attempt.id)||null});
    go("result");
  };
  const addTraining = e => {
    e.preventDefault();
    if(!newTraining.title.trim())return;
    update({trainings:[...db.trainings,{...newTraining,id:`cap-${crypto.randomUUID().slice(0,8)}`,duration:Number(newTraining.duration),active:true,questions:[]}]});
    setNewTraining({title:"",duration:2,description:""});setNotice("Capacitación creada. Agrega y publica sus preguntas en el módulo de administración."); 
  };
  const filteredAttempts=db.attempts.filter(a=>(a.name+" "+a.dni+" "+a.trainingTitle+" "+a.site).toLowerCase().includes(filter.toLowerCase()));
  const verified=db.certificates.find(c=>c.code.toLowerCase()===verifyCode.trim().toLowerCase());

  return <div className="app">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">P</div><div><b>GRUPO PANA</b><small>SEGURIDAD Y SALUD EN EL TRABAJO</small></div></div>
      <div className="top-actions"><span className="demo-tag">MODO DEMOSTRACIÓN</span><button className="role-switch" onClick={()=>{setRole(role==="worker"?"admin":"worker");go("home");}}><Settings size={16}/>{role==="worker"?"Vista administrador":"Vista trabajador"}</button></div>
    </header>
    <div className="shell">
      <aside className="sidebar">
        <div className="side-label">MENÚ PRINCIPAL</div>
        {(role==="worker"?[
          ["home","Inicio",LayoutDashboard],["catalog","Capacitaciones",BookOpen],["verify","Verificar certificado",FileCheck2]
        ]:[
          ["dashboard","Panel general",LayoutDashboard],["records","Evaluaciones",ClipboardList],["trainings","Capacitaciones",GraduationCap],["certificates","Certificados",Award],["workers","Trabajadores",Users]
        ]).map(([id,label,Icon])=><button key={id} className={`nav ${page===id?"active":""}`} onClick={()=>go(id)}><Icon size={18}/>{label}</button>)}
        <div className="sidebar-bottom"><ShieldCheck size={18}/><span>Gestión SST<br/><small>Grupo PANA</small></span></div>
      </aside>
      <main className="main">
        {notice&&<div className="notice"><AlertCircle size={17}/>{notice}<button onClick={()=>setNotice("")}>×</button></div>}
        {role==="worker"&&page==="home"&&<section className="welcome">
          <div className="eyebrow">PORTAL DEL COLABORADOR</div><h1>Capacítate. Evalúate.<br/><em>Demuestra lo que sabes.</em></h1>
          <p>Accede a tus evaluaciones de Seguridad y Salud en el Trabajo y obtén tu certificado cuando alcances la calificación aprobatoria.</p>
          <button className="primary" onClick={()=>go("catalog")}>Ver capacitaciones <ArrowRight size={17}/></button>
          <div className="welcome-strip"><div><ShieldCheck/><b>Evaluación segura</b><small>Preguntas de conocimiento SST</small></div><div><Award/><b>Certificado verificable</b><small>Emisión al aprobar</small></div><div><Users/><b>Acceso por sede</b><small>Registro del colaborador</small></div></div>
        </section>}
        {role==="worker"&&page==="catalog"&&<><div className="page-head"><div><div className="eyebrow">FORMACIÓN SST</div><h1>Capacitaciones disponibles</h1><p>Selecciona una capacitación para iniciar tu evaluación.</p></div></div>
          <div className="worker-form card"><h3>Identificación del colaborador</h3><div className="form-grid"><Field label="DNI" value={worker.dni} onChange={v=>setWorker({...worker,dni:v})} placeholder="Número de documento"/><Field label="Nombres y apellidos" value={worker.name} onChange={v=>setWorker({...worker,name:v})} placeholder="Nombre completo"/><Field label="Sede" value={worker.site} onChange={v=>setWorker({...worker,site:v})} placeholder="Ej. Iquitos"/><Field label="Cargo" value={worker.position} onChange={v=>setWorker({...worker,position:v})} placeholder="Cargo (opcional)"/></div></div>
          <div className="training-grid">{activeTrainings.map(t=><article className="training-card card" key={t.id}><div className="training-icon"><GraduationCap/></div><span className="mini-tag">CAPACITACIÓN SST</span><h3>{t.title}</h3><p>{t.description}</p><div className="training-meta"><span>{t.duration} horas</span><span>{t.questions.length} preguntas</span></div><div className="attempt-note">Intentos utilizados: {worker.dni?attemptsFor(worker.dni,t.id).length:0} de 2</div><button className="primary full" onClick={()=>startAssessment(t.id)}>Iniciar evaluación <ArrowRight size={16}/></button></article>)}</div>
        </>}
        {role==="worker"&&page==="assessment"&&currentTraining&&<><div className="page-head"><div className="eyebrow">EVALUACIÓN SST</div><h1>{currentTraining.title}</h1><p>Selecciona una sola alternativa por pregunta. Debes responder todas.</p></div><div className="assessment-layout"><div>{questions.map((q,i)=><div className="question card" key={i}><div className="question-top"><b>Pregunta {i+1}</b><span>{i+1} / {questions.length}</span></div><h3>{q.q}</h3><div className="answers">{q.a.map((a,j)=><label className={`answer ${Number(answers[i])===j?"chosen":""}`} key={j}><input type="radio" name={`q${i}`} checked={Number(answers[i])===j} onChange={()=>setAnswers({...answers,[i]:j})}/><span className="option-letter">{String.fromCharCode(65+j)}</span>{a}</label>)}</div></div>)}</div><aside className="exam-aside card"><b>Resumen</b><div className="big-number">{Object.keys(answers).length}<small>/{questions.length}</small></div><p>Preguntas respondidas</p><div className="progress"><span style={{width:`${Object.keys(answers).length/questions.length*100}%`}}/></div><p className="muted">Nota mínima: 14/20</p><p className="muted">Intentos disponibles: {2-attemptsFor(worker.dni,selected).length}</p><button className="primary full" onClick={submitAssessment}>Enviar evaluación</button><small className="muted">Revisa tus respuestas antes de enviar. El envío no se puede deshacer.</small></aside></div></>}
        {role==="worker"&&page==="result"&&result&&<div className="result-wrap"><div className={`result-icon ${result.attempt.passed?"good":"bad"}`}>{result.attempt.passed?<CheckCircle2 size={38}/>:<XCircle size={38}/>}</div><div className="eyebrow">RESULTADO DE EVALUACIÓN</div><h1>{result.attempt.passed?"¡Felicitaciones, aprobaste!":"Evaluación no aprobada"}</h1><p>{result.attempt.passed?"Has alcanzado la calificación mínima. Tu certificado está disponible.":"Puedes revisar el contenido y utilizar tu segundo intento, si aún está disponible."}</p><div className="score-card card"><span>Tu calificación</span><strong>{result.attempt.score.toFixed(1)}<small>/20</small></strong><div className="score-track"><span style={{width:`${result.attempt.percent}%`}}/></div><small>{result.attempt.correct} respuestas correctas de {result.attempt.total}</small></div>{result.certificate?<><Certificate cert={result.certificate}/><button className="primary" onClick={()=>window.print()}><Download size={17}/> Imprimir / guardar certificado PDF</button></>:<button className="primary" onClick={()=>go("catalog")}>Volver a capacitaciones</button>}</div>}
        {role==="worker"&&page==="verify"&&<><div className="page-head"><div className="eyebrow">VALIDACIÓN</div><h1>Verificar certificado</h1><p>Ingresa el código que aparece en el documento.</p></div><div className="verify-box card"><Field label="Código de certificado" value={verifyCode} onChange={setVerifyCode} placeholder="PANA-SST-2026-XXXXXXXX"/>{verifyCode&&<div className={verified?"verify-good":"verify-bad"}>{verified?<><CheckCircle2/> <div><b>Certificado encontrado</b><p>{verified.name} · {verified.trainingTitle} · Estado: {verified.status}</p></div></>:<><AlertCircle/>No se encontró un certificado con ese código.</>}</div>}</div></>}
        {role==="admin"&&page==="dashboard"&&<><div className="page-head"><div><div className="eyebrow">ADMINISTRACIÓN SST</div><h1>Panel de control</h1><p>Resumen de evaluaciones y certificaciones registradas en este navegador.</p></div></div><div className="stats-grid"><Stat icon={Users} label="Trabajadores registrados" value={db.workers.length}/><Stat icon={GraduationCap} label="Capacitaciones" value={db.trainings.length}/><Stat icon={ClipboardList} label="Evaluaciones realizadas" value={db.attempts.length}/><Stat icon={Award} label="Certificados emitidos" value={db.certificates.length}/></div><div className="two-col"><div className="card panel"><h3>Últimas evaluaciones</h3><Records rows={db.attempts.slice(-6).reverse()}/></div><div className="card panel"><h3>Resultados</h3><div className="result-bars"><div><span>Aprobados</span><b>{db.attempts.filter(a=>a.passed).length}</b></div><div className="bar"><i style={{width:`${db.attempts.length?db.attempts.filter(a=>a.passed).length/db.attempts.length*100:0}%`}}/></div><div><span>Desaprobados</span><b>{db.attempts.filter(a=>!a.passed).length}</b></div><div className="bar"><i className="redbar" style={{width:`${db.attempts.length?db.attempts.filter(a=>!a.passed).length/db.attempts.length*100:0}%`}}/></div></div><p className="muted small">Indicadores calculados sobre los intentos registrados.</p></div></div></>}
        {role==="admin"&&page==="records"&&<><div className="page-head"><div className="eyebrow">SEGUIMIENTO</div><h1>Evaluaciones</h1><p>Consulta los intentos y resultados de los colaboradores.</p></div><div className="card panel"><div className="table-tools"><div className="search"><Search size={17}/><input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar por trabajador, DNI, sede..."/></div><button className="secondary" onClick={()=>downloadCSV(filteredAttempts,"evaluaciones-pana-sst.csv")}>Exportar CSV <Download size={15}/></button></div><Records rows={filteredAttempts.slice().reverse()}/></div></>}
        {role==="admin"&&page==="trainings"&&<><div className="page-head"><div className="eyebrow">CONTENIDO FORMATIVO</div><h1>Capacitaciones</h1><p>Administra el catálogo de cursos SST.</p></div><div className="two-col"><form className="card panel" onSubmit={addTraining}><h3>Nueva capacitación</h3><Field label="Nombre" value={newTraining.title} onChange={v=>setNewTraining({...newTraining,title:v})} placeholder="Nombre de la capacitación" required/><Field label="Duración (horas)" type="number" value={newTraining.duration} onChange={v=>setNewTraining({...newTraining,duration:v})}/><label className="field"><span>Descripción</span><textarea value={newTraining.description} onChange={e=>setNewTraining({...newTraining,description:e.target.value})}/></label><button className="primary"><Plus size={16}/> Crear capacitación</button></form><div className="card panel"><h3>Catálogo actual</h3>{db.trainings.map(t=><div className="list-row" key={t.id}><div className="list-icon"><BookOpen/></div><div><b>{t.title}</b><small>{t.duration} horas · {t.questions.length} preguntas</small></div><span className={t.questions.length?"status":"status pending"}>{t.questions.length?"Con preguntas":"Pendiente"}</span></div>)}</div></div><div className="notice info"><AlertCircle size={17}/>En esta versión inicial, la creación de cursos está habilitada. La edición del banco de preguntas y publicación segura se implementará en la siguiente iteración.</div></>}
        {role==="admin"&&page==="certificates"&&<><div className="page-head"><div className="eyebrow">DOCUMENTOS EMITIDOS</div><h1>Certificados</h1><p>Relación de certificados generados por evaluaciones aprobadas.</p></div><div className="card panel"><div className="table-tools"><b>{db.certificates.length} certificados</b><button className="secondary" onClick={()=>downloadCSV(db.certificates,"certificados-pana-sst.csv")}>Exportar CSV <Download size={15}/></button></div><div className="table-wrap"><table><thead><tr><th>Código</th><th>Trabajador</th><th>Capacitación</th><th>Nota</th><th>Estado</th></tr></thead><tbody>{db.certificates.map(c=><tr key={c.id}><td className="code">{c.code}</td><td>{c.name}<small>{c.dni}</small></td><td>{c.trainingTitle}</td><td>{c.score}/20</td><td><span className="status">Vigente</span></td></tr>)}</tbody></table>{!db.certificates.length&&<Empty text="Todavía no se han emitido certificados."/ >}</div></div></>}
        {role==="admin"&&page==="workers"&&<><div className="page-head"><div className="eyebrow">DIRECTORIO</div><h1>Trabajadores</h1><p>Colaboradores que han participado en evaluaciones desde este navegador.</p></div><div className="card panel"><div className="table-wrap"><table><thead><tr><th>DNI</th><th>Nombre</th><th>Sede</th><th>Cargo</th><th>Intentos</th></tr></thead><tbody>{db.workers.map(w=><tr key={w.dni}><td>{w.dni}</td><td>{w.name}</td><td>{w.site}</td><td>{w.position||"—"}</td><td>{db.attempts.filter(a=>a.dni===w.dni).length}</td></tr>)}</tbody></table>{!db.workers.length&&<Empty text="Aún no hay trabajadores registrados."/ >}</div></div></>}
        <footer>© {new Date().getFullYear()} Grupo PANA · Sistema de Evaluación SST <span>Versión inicial 0.1</span></footer>
      </main>
    </div>
  </div>;
}

function Field({label,value,onChange,placeholder="",type="text",required=false}){return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required}/></label>}
function Stat({icon:Icon,label,value}){return <div className="stat card"><div className="stat-icon"><Icon size={19}/></div><span>{label}</span><b>{value}</b></div>}
function Empty({text}){return <div className="empty">{text}</div>}
function Records({rows}){return <div className="table-wrap"><table><thead><tr><th>Trabajador</th><th>Capacitación</th><th>Nota</th><th>Resultado</th><th>Fecha</th></tr></thead><tbody>{rows.map(a=><tr key={a.id}><td>{a.name}<small>{a.dni} · {a.site}</small></td><td>{a.trainingTitle}</td><td>{a.score}/20</td><td><span className={`status ${a.passed?"":"failed"}`}>{a.passed?"Aprobado":"Desaprobado"}</span></td><td>{new Date(a.date).toLocaleDateString("es-PE")}</td></tr>)}</tbody></table>{!rows.length&&<Empty text="No hay registros para mostrar."/ >}</div>}
function Certificate({cert}){const verifyUrl=`${window.location.origin}/?verificar=${encodeURIComponent(cert.code)}`;return <div className="certificate-print"><div className="cert-top"><b>GRUPO PANA</b><span>SEGURIDAD Y SALUD EN EL TRABAJO</span></div><div className="cert-body"><div className="cert-kicker">SE OTORGA EL PRESENTE</div><h2>CERTIFICADO</h2><div className="cert-sub">DE CAPACITACIÓN</div><p>Se certifica que</p><h3>{cert.name}</h3><p>identificado(a) con DNI {cert.dni}, ha aprobado satisfactoriamente la capacitación:</p><h4>{cert.trainingTitle}</h4><div className="cert-details"><span>Duración: <b>{cert.duration} horas</b></span><span>Calificación: <b>{cert.score}/20</b></span><span>Fecha: <b>{new Date(cert.date).toLocaleDateString("es-PE")}</b></span></div><div className="cert-bottom"><div className="signature"><div></div><b>Responsable de SST</b><small>Grupo PANA</small></div><div className="qr"><QRCodeSVG value={verifyUrl} size={86}/><small>Verificar certificado</small></div></div><div className="cert-code">CÓDIGO DE VALIDACIÓN: {cert.code}</div></div><div className="cert-redline"/></div>}
function downloadCSV(rows,name){const keys=rows.length?Object.keys(rows[0]):[];const csv=[keys.join(","),...rows.map(r=>keys.map(k=>`"${String(r[k]??"").replaceAll('"','""')}"`).join(","))].join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href);}
