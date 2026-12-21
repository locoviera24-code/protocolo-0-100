import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../workout-features.js', import.meta.url), 'utf8');
const taxonomySource = await readFile(new URL('../progress/muscle-taxonomy.js', import.meta.url), 'utf8');
const setModelSource = await readFile(new URL('../gym/set-model.js', import.meta.url), 'utf8');
const equipmentSource = await readFile(new URL('../gym/equipment.js', import.meta.url), 'utf8');
const loadGuidanceSource = await readFile(new URL('../gym/workout-load-guidance.js', import.meta.url), 'utf8');
const metricsSource = await readFile(new URL('../workout-metrics.js', import.meta.url), 'utf8');
const anomalySource = await readFile(new URL('../gym/anomaly-detector.js', import.meta.url), 'utf8');
const quickActionsSource = await readFile(new URL('../gym/workout-quick-actions.js', import.meta.url), 'utf8');
const nativeImporterSource = await readFile(new URL('../gym/native-workout-importer.js', import.meta.url), 'utf8');
const rankingSource = await readFile(new URL('../workout-ranking.js', import.meta.url), 'utf8');
const storeSource = await readFile(new URL('../workout-store.js', import.meta.url), 'utf8');
const planSource = await readFile(new URL('../workout-plan.js', import.meta.url), 'utf8');
const uiSource = await readFile(new URL('../workout-ui.js', import.meta.url), 'utf8');
assert.match(source,/planExerciseEditorCard/);
assert.match(source,/Edición avanzada en texto/);
assert.match(source,/data-plan-field="targetSets"/);
assert.match(source,/data-plan-field="repsMin"/);
assert.match(source,/data-plan-field="targetRirMin"/);
assert.match(source,/data-plan-field="targetRirMax"/);
assert.match(source,/data-plan-field="progressionMode"/);
assert.match(source,/data-plan-field="incrementKg"/);
assert.match(source,/data-plan-field="restSeconds"/);
assert.match(source,/undoPlanExerciseDelete/);
assert.match(source,/addPlanLibraryExercise/);
assert.match(source,/EXERCISE_LIBRARY_VERSION/);
assert.match(source,/migrateExerciseLibrary/);
assert.match(source,/exerciseLibraryEditor/);
for(const delta of ['-5','-0.5','0.5','5'])assert.ok(source.includes(`data-quick-adjust="weight:${delta}"`),`Falta ajuste directo ${delta} kg.`);
assert.doesNotMatch(source,/data-quick-weight-step|quickWeightAdjustmentStep===0\.5\?5:0\.5/);
assert.match(source,/quickStickyActions/);
assert.match(source,/restTimerEnabled/);
assert.match(source,/hapticEnabled/);
assert.match(source,/undoDeleteQuickSetPayload/);

function createContext(preloaded = {}, today = '2026-06-22') {
  const store = new Map(Object.entries(preloaded));
  let uidCounter=0;
  const context = {
    console,
    window: null,
    document: {
      getElementById() { return null; },
      head: { appendChild() {} },
      createElement() { return {id: '', textContent: ''}; }
    },
    localStorage: {
      getItem(key) { return store.has(key) ? store.get(key) : null; },
      setItem(key, value) { store.set(key, String(value)); },
      removeItem(key) { store.delete(key); }
    },
    getLocalData(key, fallback) {
      try {
        const raw = store.has(key) ? store.get(key) : null;
        return raw === null ? fallback : JSON.parse(raw) ?? fallback;
      } catch {
        return fallback;
      }
    },
    setLocalData(key, value) { store.set(key, JSON.stringify(value)); },
    uid(prefix) { uidCounter+=1; return `${prefix}_test_${uidCounter}`; },
    todayStr() { return today; },
    escapeHtml(value) { return String(value ?? ''); },
    flash() {},
    setModule() {},
    renderGym() {},
    GYM_SESSIONS_KEY: 'protocolo_0_100_gym_sessions_v1'
  };
  context.window = context;
  const vmContext=vm.createContext(context);
  vm.runInContext(taxonomySource, vmContext, {filename: 'progress/muscle-taxonomy.js'});
  vm.runInContext(setModelSource, vmContext, {filename: 'gym/set-model.js'});
  vm.runInContext(equipmentSource, vmContext, {filename: 'gym/equipment.js'});
  vm.runInContext(storeSource, vmContext, {filename: 'workout-store.js'});
  vm.runInContext(planSource, vmContext, {filename: 'workout-plan.js'});
  vm.runInContext(metricsSource, vmContext, {filename: 'workout-metrics.js'});
  vm.runInContext(anomalySource, vmContext, {filename: 'gym/anomaly-detector.js'});
  vm.runInContext(quickActionsSource, vmContext, {filename: 'gym/workout-quick-actions.js'});
  vm.runInContext(nativeImporterSource, vmContext, {filename: 'gym/native-workout-importer.js'});
  vm.runInContext(uiSource, vmContext, {filename: 'workout-ui.js'});
  vm.runInContext(rankingSource, vmContext, {filename: 'workout-ranking.js'});
  vm.runInContext(loadGuidanceSource, vmContext, {filename: 'gym/workout-load-guidance.js'});
  vm.runInContext(source, vmContext, {filename: 'workout-features.js'});
  return {context, store};
}

const {context, store} = createContext();
const workout = context.WORKOUT_FEATURES;
assert.equal(workout.planForDate('2026-06-22').name, 'Torso A');
assert.equal(workout.planForDate('2026-06-23').name, 'Pierna A');
assert.equal(workout.planForDate('2026-06-24').name, 'Torso B');
assert.equal(workout.planForDate('2026-06-25').name, 'Pierna B');
assert.equal(workout.planForDate('2026-06-26').name, 'Torso C');
assert.equal(workout.planForDate('2026-06-27').message, 'Hoy toca descanso o actividad suave.');
assert.equal(workout.planForDate('2026-06-28').message, 'Hoy toca descanso o revisión semanal.');
assert.ok(workout.planForDate('2026-06-22').exercises.some(exercise => exercise.name === 'Press de banca'));
assert.ok(workout.planForDate('2026-06-22').exercises.some(exercise => exercise.name === 'Dominadas' && exercise.bodyweight));
assert.ok(workout.planForDate('2026-06-23').exercises.some(exercise => exercise.name === 'Máquina de aductores, cerrar piernas'));
assert.ok(workout.planForDate('2026-06-23').exercises.some(exercise => exercise.name === 'Elevación de punta del pie / tibial anterior'));

const {context: restContext, store: restStore} = createContext({}, '2026-06-27');
const restWorkout = restContext.WORKOUT_FEATURES;
const factoryRestPlanBefore = restWorkout.getWeeklyWorkoutPlan();
assert.equal(restWorkout.getQuickWorkoutState({date:'2026-06-27'}).type,'rest');
assert.deepEqual(JSON.parse(restStore.get(restWorkout.keys.workoutSessions)),[],'Consultar Gym en descanso no debe crear una sesión');
assert.equal(restWorkout.buildWorkoutWidgetState('2026-06-27').workoutSession,null,'Renderizar el widget en descanso no debe crear una sesión');
assert.equal(restWorkout.saveQuickSetPayload({date:'2026-06-27',reps:8,weight:0}).reason,'rest','Guardar sin inicio explícito no debe crear una sesión');
assert.deepEqual(JSON.parse(restStore.get(restWorkout.keys.workoutSessions)),[]);
const restStarted = restWorkout.startWorkoutPayload({date:'2026-06-27'});
assert.equal(restStarted.ok,true);
assert.equal(restStarted.reused,false);
assert.equal(restStarted.session.status,'en progreso');
assert.equal(restStarted.session.routine.name,'Entrenamiento libre');
assert.equal(restStarted.session.exercises.length,0);
assert.equal(restStarted.state.type,'workout');
assert.equal(restWorkout.buildWorkoutWidgetState('2026-06-27').type,'workout');
assert.equal(restWorkout.buildWorkoutWidgetState('2026-06-27').routineName,'Entrenamiento libre');
const restStartedAgain = restWorkout.startWorkoutPayload({date:'2026-06-27'});
assert.equal(restStartedAgain.reused,true);
assert.equal(restStartedAgain.session.id,restStarted.session.id);
assert.equal(JSON.parse(restStore.get(restWorkout.keys.workoutSessions)).length,1,'Inicio repetido debe reutilizar la sesión activa');
const restExercise = restWorkout.addManualExercisePayload({date:'2026-06-27',name:'Press de banca',muscle:'Pecho',persistScope:'session'});
assert.equal(restExercise.ok,true);
assert.equal(restExercise.session.id,restStarted.session.id);
const restSet = restWorkout.saveQuickSetPayload({date:'2026-06-27',exerciseId:restExercise.exercise.id,measurementMode:'reps',reps:8,weight:0,durationSeconds:60,distanceMeters:1000});
assert.equal(restSet.ok,true);
assert.deepEqual(
  {reps:restSet.set.reps,durationSeconds:restSet.set.durationSeconds,distanceMeters:restSet.set.distanceMeters,paceSecondsPerKm:restSet.set.paceSecondsPerKm},
  {reps:8,durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0}
);
const editedRestSet=restWorkout.updateQuickSetPayload({date:'2026-06-27',exerciseId:restExercise.exercise.id,setId:restSet.set.id,measurementMode:'reps',reps:9,weight:0,durationSeconds:60,distanceMeters:1000});
assert.equal(editedRestSet.ok,true);
assert.deepEqual({reps:editedRestSet.set.reps,durationSeconds:editedRestSet.set.durationSeconds,distanceMeters:editedRestSet.set.distanceMeters},{reps:9,durationSeconds:0,distanceMeters:0});
const secondRestSet=restWorkout.saveQuickSetPayload({date:'2026-06-27',exerciseId:restExercise.exercise.id,measurementMode:'reps',reps:7,weight:0});
assert.equal(restWorkout.undoSavedQuickSetPayload(secondRestSet.undoReceipt).ok,true);
assert.equal(restWorkout.getQuickWorkoutState({date:'2026-06-27',exerciseId:restExercise.exercise.id}).currentSets.length,1,'Deshacer debe operar sobre la misma sesión libre');
assert.deepEqual(restWorkout.getWeeklyWorkoutPlan(),factoryRestPlanBefore,'Entrenar durante descanso no debe mutar el plan factory');
assert.equal(restWorkout.planForDate('2026-06-27').type,'rest');
const reloadedRest = createContext(Object.fromEntries(restStore), '2026-06-27');
const reloadedRestWorkout = reloadedRest.context.WORKOUT_FEATURES;
assert.equal(reloadedRestWorkout.getQuickWorkoutState({date:'2026-06-27'}).session.id,restStarted.session.id,'Reload debe recuperar la misma sesión');
assert.equal(reloadedRestWorkout.startWorkoutPayload({date:'2026-06-27'}).session.id,restStarted.session.id,'Reanudar no debe duplicar la sesión');
assert.equal(JSON.parse(reloadedRest.store.get(reloadedRestWorkout.keys.workoutSessions)).length,1);

const customRestPlan=structuredClone(factoryRestPlanBefore);
customRestPlan.saturday={...customRestPlan.saturday,name:'Descanso personalizado',message:'Recuperación elegida.',suggestions:['caminar'],exercises:[customRestPlan.monday.exercises[0]]};
const customRestContext=createContext({[restWorkout.keys.weeklyWorkoutPlan]:JSON.stringify(customRestPlan)},'2026-06-27');
const customRestWorkout=customRestContext.context.WORKOUT_FEATURES;
const customBefore=customRestWorkout.getWeeklyWorkoutPlan();
const customStarted=customRestWorkout.startWorkoutPayload({date:'2026-06-27'});
assert.equal(customStarted.ok,true);
assert.equal(customStarted.state.exercises.length,0,'Una sesión libre no debe mostrar ejercicios residuales de un REST_DAY legado');
assert.equal(customRestWorkout.buildWorkoutWidgetState('2026-06-27').exercises.length,0,'El widget no debe proyectar ejercicios que no pertenecen a la sesión libre');
assert.deepEqual(customRestWorkout.getWeeklyWorkoutPlan(),customBefore,'La excepción diaria no debe mutar un plan existente');
assert.equal(customRestWorkout.planForDate('2026-06-27').name,'Descanso personalizado');

const normalDayContext=createContext({},'2026-06-22');
const normalDayWorkout=normalDayContext.context.WORKOUT_FEATURES;
const normalPlanBefore=normalDayWorkout.getWeeklyWorkoutPlan();
const normalStarted=normalDayWorkout.startWorkoutPayload({date:'2026-06-22'});
assert.equal(normalStarted.session.routine.name,'Torso A');
assert.ok(normalStarted.session.exercises.length>0,'Un día normal conserva los ejercicios planificados');
assert.deepEqual(normalDayWorkout.getWeeklyWorkoutPlan(),normalPlanBefore);
const renamedNormalPlan=structuredClone(normalPlanBefore);
renamedNormalPlan.monday.name='Torso actual';
normalDayContext.store.set(normalDayWorkout.keys.weeklyWorkoutPlan,JSON.stringify(renamedNormalPlan));
assert.equal(normalDayWorkout.buildWorkoutWidgetState('2026-06-22').routineName,'Torso A','Editar el plan no cambia el snapshot de la sesión iniciada');
renamedNormalPlan.monday.exercises=[];
renamedNormalPlan.monday.muscles=[];
normalDayContext.store.set(normalDayWorkout.keys.weeklyWorkoutPlan,JSON.stringify(renamedNormalPlan));
assert.deepEqual(normalDayWorkout.getQuickWorkoutState().session,normalStarted.session);
assert.deepEqual(normalDayWorkout.buildWorkoutWidgetState().exercises.map(e=>e.id),normalStarted.session.exercises.map(e=>e.id));
assert.deepEqual(normalDayWorkout.buildWorkoutWidgetState().muscles,normalStarted.session.routine.muscles);
assert.equal(normalDayWorkout.buildWorkoutWidgetState().weeklyWorkoutPlan.monday.name,'Torso actual');

{
  const own=createContext(),w=own.context.WORKOUT_FEATURES,planBefore=w.getWeeklyWorkoutPlan(),libraryBefore=w.getExerciseLibrary();
  const writes=[],set=own.store.set.bind(own.store);
  own.store.set=(key,value)=>{if(key===w.keys.workoutSessions)writes.push(JSON.parse(value));return set(key,value);};
  const args={startMode:'own',name:'Press de banca',persistScope:'session',rememberForWeekday:false,saveToLibrary:false};
  assert.equal(w.addManualExercisePayload({...args,name:' '}).reason,'missing-name');
  assert.equal(writes.length,0,'Validar antes de crear una sesión propia');
  const first=w.addManualExercisePayload(args);
  assert.equal(first.ok,true);
  assert.equal(writes.length,1,'No persistir una sesión vacía intermedia');
  assert.equal(writes[0].length,1);assert.equal(writes[0][0].exercises.length,1);
  assert.equal(first.session.routine.name,'Entrenamiento libre');
  assert.equal(first.exercise.name,'Press de banca');
  assert.deepEqual(Array.from(first.session.routine.muscles),['Pecho']);
  assert.deepEqual(w.getWeeklyWorkoutPlan(),planBefore);assert.deepEqual(w.getExerciseLibrary(),libraryBefore);
  assert.equal(w.addManualExercisePayload(args).session.id,first.session.id);
  assert.equal(w.startWorkoutPayload().session.id,first.session.id,'Un start nunca reemplaza la sesión activa');
  const saved=w.saveQuickSetPayload({exerciseId:first.exercise.id,reps:8,weight:80,measurementMode:'reps',durationSeconds:60,distanceMeters:1000});
  assert.equal(saved.ok,true);
  assert.equal(saved.session.exercises[0].sets[0].durationSeconds,0);
  assert.equal(saved.session.exercises[0].sets[0].distanceMeters,0);
  const changed=structuredClone(planBefore);changed.monday.name='Otro plan';changed.monday.exercises=[];
  own.store.set(w.keys.weeklyWorkoutPlan,JSON.stringify(changed));
  const reloaded=createContext(Object.fromEntries(own.store)).context.WORKOUT_FEATURES;
  assert.equal(reloaded.getQuickWorkoutState().session.id,first.session.id);
  assert.equal(reloaded.getQuickWorkoutState().exercises.length,1);
  assert.equal(reloaded.buildWorkoutWidgetState().routineName,'Entrenamiento libre');
}
for(const value of [[],undefined,null,{}]){
  const sample=createContext(),w=sample.context.WORKOUT_FEATURES;
  const session=w.startWorkoutPayload().session;
  session.exercises=value;
  session.routine.name='NO DEBE FILTRARSE';session.routine.muscles=['NO-DEBE-FILTRARSE'];
  const plan=w.getWeeklyWorkoutPlan();plan.monday.name='PLAN TAMPOCO';plan.monday.muscles=['PLAN-NO'];
  sample.store.set(w.keys.weeklyWorkoutPlan,JSON.stringify(plan));
  sample.store.set(w.keys.workoutSessions,JSON.stringify([session]));
  const before=sample.store.get(w.keys.workoutSessions);
  const state=w.getQuickWorkoutState(),widget=w.buildWorkoutWidgetState();
  assert.equal(state.exercises.length,0);assert.equal(widget.exercises.length,0);
  assert.equal(widget.currentExerciseId,'');
  if(!Array.isArray(value)){
    assert.equal(state.error,'invalid-session');assert.equal(widget.workoutSession,null);
    assert.equal(widget.status,'invalid-data');assert.equal(widget.type,'unavailable');
    for(const key of ['currentExerciseId','currentExerciseName','routineName'])assert.equal(widget[key],'');
    for(const key of ['currentSets','exercises','muscles'])assert.equal(widget[key].length,0);
    for(const key of ['currentExerciseSets','currentMuscleSets','totalExercises','totalSets','totalVolume'])assert.equal(widget[key],0);
    assert.doesNotMatch(JSON.stringify(widget),/NO DEBE FILTRARSE|NO-DEBE-FILTRARSE|PLAN TAMPOCO|PLAN-NO|Ajusta reps|Toca Guardar/);
    assert.equal(w.startWorkoutPayload().reason,'invalid-session');
    assert.equal(w.addManualExercisePayload({startMode:'own',name:'Press de banca'}).reason,'invalid-session');
    assert.equal(w.finishWorkoutPayload().reason,'invalid-session');
    assert.equal(w.replaceSessionPayload(session).reason,'invalid-session');
  }else {assert.equal(state.error,null);assert.equal(widget.muscles[0],'NO-DEBE-FILTRARSE');}
  assert.equal(sample.store.get(w.keys.workoutSessions),before,'No reparar ni reescribir datos durante lectura');
}

for(const muscles of [{},'Pecho']){
  const sample=createContext(),w=sample.context.WORKOUT_FEATURES,session=w.startWorkoutPayload().session;
  session.exercises=[];session.routine.name='Sesión corrupta';session.routine.muscles=muscles;
  sample.store.set(w.keys.workoutSessions,JSON.stringify([session]));
  const before=sample.store.get(w.keys.workoutSessions);
  assert.equal(w.getQuickWorkoutState().error,'invalid-session');
  assert.equal(w.buildWorkoutWidgetState().status,'invalid-data');
  assert.equal(w.startWorkoutPayload().reason,'invalid-session');
  assert.equal(w.addManualExercisePayload({name:'Press de banca'}).reason,'invalid-session');
  assert.equal(sample.store.get(w.keys.workoutSessions),before);
}
{
  const sample=createContext(),w=sample.context.WORKOUT_FEATURES,session=w.startWorkoutPayload().session;
  const plan=w.getWeeklyWorkoutPlan();plan.monday.name='Push';sample.store.set(w.keys.weeklyWorkoutPlan,JSON.stringify(plan));
  session.routine.name='';sample.store.set(w.keys.workoutSessions,JSON.stringify([session]));
  assert.equal(w.buildWorkoutWidgetState().routineName,'Entrenamiento');
  assert.match(w.getQuickWorkoutState().title,/Entrenamiento$/);
  for(const routine of [undefined,null,'Push',[]]){
    session.routine=routine;sample.store.set(w.keys.workoutSessions,JSON.stringify([session]));
    const before=sample.store.get(w.keys.workoutSessions),library=JSON.stringify(w.getExerciseLibrary());
    assert.equal(w.addManualExercisePayload({name:'Press de banca',saveToLibrary:true,rememberForWeekday:true}).reason,'invalid-session');
    assert.equal(sample.store.get(w.keys.workoutSessions),before);
    assert.equal(JSON.stringify(w.getExerciseLibrary()),library);
    assert.equal(w.getWeeklyWorkoutPlan().monday.name,'Push');
  }
}

const widgetState = workout.buildWorkoutWidgetState('2026-06-22');
assert.equal(widgetState.title, 'Lunes — Torso A');
assert.equal(widgetState.schemaVersion, 3);
assert.equal(widgetState.currentExerciseName, 'Apertura sentado / Peck deck');
assert.equal(widgetState.quickLog.reps, 8);
assert.equal(widgetState.quickLog.unit, 'kg');
assert.equal(widgetState.quickLog.weightStep, 0.5);
assert.equal(widgetState.quickLog.weightFastStep, 5);
assert.equal(widgetState.quickLog.weightAdjustmentStep, 0.5);
assert.equal(widgetState.currentExerciseSets, 0);
assert.equal(widgetState.currentMuscleSets, 0);
assert.equal(widgetState.currentMuscleName, 'Pecho');
assert.ok(widgetState.weeklyWorkoutPlan.monday);
assert.ok(widgetState.exerciseHistory);
assert.ok(widgetState.exercises.length >= 9);
assert.ok(widgetState.exerciseLoadGuidance[widgetState.currentExerciseId]);
assert.equal(widgetState.exercises[0].muscleClassificationSnapshot.classificationStatus,'official');
assert.deepEqual(Array.from(widgetState.exercises[0].muscleClassificationSnapshot.primaryMuscles),['chest']);
assert.equal(store.has(workout.keys.weeklyWorkoutPlan), true);

const {context: quickContext, store: quickStore} = createContext();
const quickWorkout = quickContext.WORKOUT_FEATURES;
const quickState = quickWorkout.getQuickWorkoutState({date: '2026-06-22'});
assert.equal(quickState.title, widgetState.title);
assert.equal(quickState.currentExerciseName, 'Apertura sentado / Peck deck');
const quickSaved = quickWorkout.saveQuickSetPayload({
  date: '2026-06-22',
  exerciseId: quickState.currentExerciseId,
  reps: 10,
  weight: 20.5,
  durationSeconds: 60,
  distanceMeters: 1000,
  bodyweight: false
});
assert.equal(quickSaved.ok, true);
assert.equal(quickSaved.set.weight, 20.5);
assert.equal(quickSaved.set.durationSeconds, 0);
assert.equal(quickSaved.set.distanceMeters, 0);
assert.equal(quickSaved.set.paceSecondsPerKm, 0);
assert.equal(quickSaved.set.setType, 'working');
assert.equal(quickSaved.set.completed, true);
const firstCapturedSession=JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions))[0];
assert.equal(firstCapturedSession.exercises[0].muscleClassificationSnapshot.classificationStatus,'official');
assert.equal(firstCapturedSession.exercises[0].muscleClassificationSnapshot.classificationConfidence,'high');
assert.equal(firstCapturedSession.exercises[0].muscleClassificationSnapshot.capturedAt,firstCapturedSession.startedAt);
assert.equal(JSON.parse(quickStore.get(quickWorkout.keys.exercisePreferences)).exercises['peck-deck'].totalUses, 1);
const quickAfterSave = quickWorkout.getQuickWorkoutState({date: '2026-06-22', exerciseId: quickState.currentExerciseId});
assert.equal(quickAfterSave.currentExerciseSets, 1);
assert.equal(quickAfterSave.currentSets.length, 1);
const quickWidgetAfterSave=quickWorkout.buildWorkoutWidgetState('2026-06-22');
assert.equal(quickWidgetAfterSave.exerciseLoadGuidance[quickState.currentExerciseId].lastComparableSet.weightKg,20.5);
assert.equal(quickWidgetAfterSave.exerciseLoadGuidance[quickState.currentExerciseId].historicalLoadRecord.weightKg,20.5);
const quickUpdated = quickWorkout.updateQuickSetPayload({
  date: '2026-06-22',
  exerciseId: quickState.currentExerciseId,
  setId: quickSaved.set.id,
  reps: 9,
  weight: 22.5,
  setType: 'backoff',
  bodyweight: false
});
assert.equal(quickUpdated.ok, true);
assert.equal(quickUpdated.set.reps, 9);
assert.equal(quickUpdated.set.weight, 22.5);
assert.equal(quickUpdated.set.setType, 'backoff');
assert.equal(quickWorkout.getQuickWorkoutState({date: '2026-06-22', exerciseId: quickState.currentExerciseId}).currentSets[0].weight, 22.5);
const quickDeleted = quickWorkout.deleteQuickSetPayload({
  date: '2026-06-22',
  exerciseId: quickState.currentExerciseId,
  setId: quickSaved.set.id
});
assert.equal(quickDeleted.ok, true);
assert.equal(quickDeleted.state.currentExerciseSets, 0);
assert.equal(quickWorkout.canUndoQuickSetDelete(),true);
const quickRestored=quickWorkout.undoDeleteQuickSetPayload();
assert.equal(quickRestored.ok,true);
assert.equal(quickRestored.state.currentExerciseSets,1);
assert.equal(quickRestored.state.currentSets[0].weight,22.5);
assert.equal(quickWorkout.canUndoQuickSetDelete(),false);

const {context: savedUndoContext} = createContext();
const savedUndoWorkout=savedUndoContext.WORKOUT_FEATURES;
const savedUndoState=savedUndoWorkout.getQuickWorkoutState({date:'2026-06-22'});
const firstSavedUndo=savedUndoWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:savedUndoState.currentExerciseId,reps:8,weight:60});
const secondSavedUndo=savedUndoWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:savedUndoState.currentExerciseId,reps:7,weight:62.5});
assert.deepEqual(Object.keys(firstSavedUndo.undoReceipt.snapshot).sort(),['addedLoadKg','assistanceKg','barWeightKg','bodyweight','completed','distanceMeters','durationSeconds','equipmentId','excludeFromProgression','excludeFromRecords','id','laterality','loadMode','measurementMode','note','reps','rir','rpe','savedAt','setType','weight','weightKg'].sort(),'Deshacer debe capturar el snapshot canonico del set');
const exactUndo=savedUndoWorkout.undoSavedQuickSetPayload(firstSavedUndo.undoReceipt);
assert.equal(exactUndo.ok,true);
assert.deepEqual(Array.from(exactUndo.state.currentSets).map(set=>set.id),[secondSavedUndo.set.id],'Deshacer debe retirar solamente el setId anunciado');
const repeatedUndo=savedUndoWorkout.undoSavedQuickSetPayload(firstSavedUndo.undoReceipt);
assert.equal(repeatedUndo.alreadyUndone,true,'Deshacer repetido debe ser idempotente');
assert.equal(repeatedUndo.reason,'already-undone');
const editedSaved=savedUndoWorkout.updateQuickSetPayload({date:'2026-06-22',exerciseId:savedUndoState.currentExerciseId,setId:secondSavedUndo.set.id,reps:6,weight:65});
assert.equal(editedSaved.ok,true);
assert.equal(savedUndoWorkout.undoSavedQuickSetPayload(secondSavedUndo.undoReceipt).reason,'set-edited','Una serie editada no debe eliminarse silenciosamente');
const sameValueSaved=savedUndoWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:savedUndoState.currentExerciseId,reps:5,weight:70});
assert.equal(savedUndoWorkout.updateQuickSetPayload({date:'2026-06-22',exerciseId:savedUndoState.currentExerciseId,setId:sameValueSaved.set.id,reps:5,weight:70}).ok,true);
assert.equal(savedUndoWorkout.undoSavedQuickSetPayload(sameValueSaved.undoReceipt).reason,'set-edited','Deshacer debe detectar una edicion aunque los valores finales coincidan');

const {context:modeIntegrityContext}=createContext();
const modeIntegrityWorkout=modeIntegrityContext.WORKOUT_FEATURES;
const modeIntegrityState=modeIntegrityWorkout.getQuickWorkoutState({date:'2026-06-22'});
const timedSaved=modeIntegrityWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:modeIntegrityState.currentExerciseId,measurementMode:'time',reps:8,durationSeconds:90,distanceMeters:1000,weight:0});
assert.deepEqual(
  {reps:timedSaved.set.reps,durationSeconds:timedSaved.set.durationSeconds,distanceMeters:timedSaved.set.distanceMeters,paceSecondsPerKm:timedSaved.set.paceSecondsPerKm},
  {reps:0,durationSeconds:90,distanceMeters:0,paceSecondsPerKm:0}
);
const assistanceSaved=modeIntegrityWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:modeIntegrityState.currentExerciseId,measurementMode:'assistance',loadMode:'assistance',reps:8,weight:30,durationSeconds:60,distanceMeters:1000});
assert.deepEqual(
  {reps:assistanceSaved.set.reps,assistanceKg:assistanceSaved.set.assistanceKg,durationSeconds:assistanceSaved.set.durationSeconds,distanceMeters:assistanceSaved.set.distanceMeters},
  {reps:8,assistanceKg:30,durationSeconds:0,distanceMeters:0}
);
const distanceSaved=modeIntegrityWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:modeIntegrityState.currentExerciseId,measurementMode:'distance',reps:8,durationSeconds:1500,distanceMeters:5000,weight:0});
assert.deepEqual(
  {reps:distanceSaved.set.reps,durationSeconds:distanceSaved.set.durationSeconds,distanceMeters:distanceSaved.set.distanceMeters,paceSecondsPerKm:distanceSaved.set.paceSecondsPerKm},
  {reps:0,durationSeconds:1500,distanceMeters:5000,paceSecondsPerKm:300}
);
const distanceEditedToReps=modeIntegrityWorkout.updateQuickSetPayload({date:'2026-06-22',exerciseId:modeIntegrityState.currentExerciseId,setId:distanceSaved.set.id,measurementMode:'reps',reps:6,weight:65,durationSeconds:1500,distanceMeters:5000});
assert.deepEqual(
  {reps:distanceEditedToReps.set.reps,durationSeconds:distanceEditedToReps.set.durationSeconds,distanceMeters:distanceEditedToReps.set.distanceMeters,paceSecondsPerKm:distanceEditedToReps.set.paceSecondsPerKm},
  {reps:6,durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0}
);
assert.equal(modeIntegrityWorkout.deleteQuickSetPayload({date:'2026-06-22',exerciseId:modeIntegrityState.currentExerciseId,setId:distanceSaved.set.id}).ok,true);
const restoredModeSet=modeIntegrityWorkout.undoDeleteQuickSetPayload().state.currentSets.find(set=>set.id===distanceSaved.set.id);
assert.deepEqual(
  {reps:restoredModeSet.reps,durationSeconds:restoredModeSet.durationSeconds,distanceMeters:restoredModeSet.distanceMeters,paceSecondsPerKm:restoredModeSet.paceSecondsPerKm},
  {reps:6,durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0}
);
assert.equal(quickWorkout.updateGymSettings({restTimerEnabled:true,restSeconds:75,hapticEnabled:false}).restSeconds,75);
assert.equal(JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions))[0].routine.name, 'Torso A');
const manualExercise = quickWorkout.addManualExercisePayload({
  date: '2026-06-22',
  name: 'Face pull',
  muscle: 'Hombro',
  bodyweight: false,
  persistScope: 'weekday',
  rememberForWeekday: true,
  saveToLibrary: true,
  targetDayKey: 'monday'
});
assert.equal(manualExercise.ok, true);
assert.equal(manualExercise.exercise.name, 'Face pull');
assert.equal(manualExercise.state.currentExerciseName, 'Face pull');
assert.equal(manualExercise.state.currentExerciseMuscle, 'Hombro');
assert.equal(manualExercise.remembered, true);
assert.equal(manualExercise.savedToLibrary, true);
assert.deepEqual(Array.from(manualExercise.exercise.primaryMuscles),['other']);
assert.equal(manualExercise.exercise.classificationStatus,'needs-review');
assert.equal(manualExercise.exercise.classificationConfidence,'unknown');
assert.equal(manualExercise.exercise.muscleClassificationSnapshot.classificationStatus,'needs-review');
assert.ok(quickWorkout.getPendingMuscleClassifications().some(exercise=>exercise.id===manualExercise.exercise.exerciseId));
assert.match(manualExercise.message, /proximos lunes/);
const rememberedMonday = quickWorkout.planForDate('2026-06-29').exercises.filter(exercise => exercise.exerciseId === manualExercise.exercise.exerciseId);
assert.equal(rememberedMonday.length, 1);
assert.equal(rememberedMonday[0].name, 'Face pull');
assert.equal(JSON.parse(quickStore.get(quickWorkout.keys.exerciseLibrary)).some(exercise => exercise.id === manualExercise.exercise.exerciseId && exercise.origin === 'custom'), true);
const duplicateManual = quickWorkout.addManualExercisePayload({
  date: '2026-06-22',
  name: 'face   pull',
  muscle: 'Hombro',
  persistScope: 'weekday',
  rememberForWeekday: true,
  targetDayKey: 'monday'
});
assert.equal(duplicateManual.reused, true);
assert.equal(quickWorkout.planForDate('2026-06-29').exercises.filter(exercise => exercise.exerciseId === manualExercise.exercise.exerciseId).length, 1);
const manualSaved = quickWorkout.saveQuickSetPayload({
  date: '2026-06-22',
  exerciseId: manualExercise.exercise.id,
  reps: 15,
  weight: 12.5
});
assert.equal(manualSaved.ok, true);
assert.equal(manualSaved.set.weight, 12.5);
assert.equal(JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions))[0].exercises.some(exercise => exercise.manual && exercise.name === 'Face pull'), true);
const historicalManualBefore=JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions))[0].exercises.find(exercise=>exercise.name==='Face pull');
const reviewedClassification=quickWorkout.confirmExerciseClassificationPayload({exerciseId:manualExercise.exercise.exerciseId,primaryMuscles:['side-delts','rear-delts'],secondaryMuscles:['traps']});
assert.equal(reviewedClassification.ok,true);
assert.deepEqual(Array.from(reviewedClassification.exercise.primaryMuscles),['side-delts','rear-delts']);
assert.deepEqual(Array.from(reviewedClassification.exercise.secondaryMuscles),['traps']);
assert.equal(reviewedClassification.exercise.classificationStatus,'confirmed');
assert.equal(reviewedClassification.exercise.classificationSource,'user-confirmed');
assert.equal(reviewedClassification.exercise.classificationConfidence,'high');
assert.equal(quickWorkout.getPendingMuscleClassifications().some(exercise=>exercise.id===manualExercise.exercise.exerciseId),false);
assert.deepEqual(Array.from(quickWorkout.planForDate('2026-06-29').exercises.find(exercise=>exercise.exerciseId===manualExercise.exercise.exerciseId).primaryMuscles),['side-delts','rear-delts'],'La rutina futura debe usar la clasificacion confirmada');
const historicalManualAfter=JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions))[0].exercises.find(exercise=>exercise.name==='Face pull');
assert.deepEqual(Array.from(historicalManualAfter.muscleClassificationSnapshot.primaryMuscles),['other']);
assert.deepEqual(historicalManualAfter,historicalManualBefore,'Confirmar la biblioteca no debe reescribir sesiones históricas');
assert.equal(quickWorkout.saveQuickSetPayload({date:'2026-06-29',exerciseId:manualExercise.exercise.exerciseId,reps:12,weight:10}).ok,true);
const futureManual=JSON.parse(quickStore.get(quickWorkout.keys.workoutSessions)).find(session=>session.date==='2026-06-29').exercises.find(exercise=>exercise.exerciseId===manualExercise.exercise.exerciseId);
assert.deepEqual(Array.from(futureManual.muscleClassificationSnapshot.primaryMuscles),['side-delts','rear-delts'],'Una sesion nueva debe capturar la clasificacion confirmada');
assert.equal(futureManual.muscleClassificationSnapshot.classificationStatus,'confirmed');
assert.equal(quickWorkout.confirmExerciseClassificationPayload({exerciseId:'press-banca',primaryMuscles:['chest']}).reason,'official-exercise');

const {context:typeContext,store:typeStore}=createContext();
const typeWorkout=typeContext.WORKOUT_FEATURES,typeState=typeWorkout.getQuickWorkoutState({date:'2026-06-22'});
typeWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:typeState.currentExerciseId,reps:10,weight:20,setType:'warmup'});
typeWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:typeState.currentExerciseId,reps:8,weight:60,setType:'working'});
const typedSession=JSON.parse(typeStore.get(typeWorkout.keys.workoutSessions))[0];
assert.equal(typedSession.summary.totalSets,2);
assert.equal(typedSession.summary.workingSets,1);
assert.equal(typedSession.summary.warmupSets,1);
assert.equal(typedSession.summary.totalVolume,480);
assert.equal(JSON.parse(typeStore.get(typeWorkout.keys.exerciseHistory))['peck-deck'].lastWeight,60);

const legacySetSession={id:'legacy-set-session',date:'2026-06-22',status:'en progreso',currentExerciseIndex:0,startedAt:'2026-06-22T10:00:00.000Z',routine:{name:'Legacy'},exercises:[{id:'legacy-press',exerciseId:'press-banca',name:'Press de banca',muscle:'Pecho',sets:[{id:'legacy-set',setNumber:1,reps:8,weight:50}]}]};
const {context:legacySetContext,store:legacySetStore}=createContext({protocolo_0_100_workout_sessions_v1:JSON.stringify([legacySetSession])});
assert.equal(legacySetContext.WORKOUT_FEATURES.getQuickWorkoutState({date:'2026-06-22',exerciseId:'legacy-press'}).currentSets[0].setType,'working');
assert.equal(Object.hasOwn(JSON.parse(legacySetStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0].sets[0],'setType'),false,'La lectura no debe reescribir series legacy');
const classificationPreview=legacySetContext.WORKOUT_FEATURES.previewHistoricalClassificationMigration();
assert.equal(classificationPreview.affectedSessions,1);
assert.equal(classificationPreview.affectedExercises,1);
assert.equal(Object.hasOwn(JSON.parse(legacySetStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0],'muscleClassificationSnapshot'),false,'La vista previa no debe modificar el historial');
assert.equal((await legacySetContext.WORKOUT_FEATURES.applyHistoricalClassificationMigration(classificationPreview.id)).ok,true);
const migratedHistoricalExercise=JSON.parse(legacySetStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0];
assert.equal(migratedHistoricalExercise.muscleClassificationSnapshot.classificationStatus,'official');
assert.equal(migratedHistoricalExercise.sets[0].reps,8);
assert.equal((await legacySetContext.WORKOUT_FEATURES.undoHistoricalClassificationMigration()).ok,true);
assert.equal(Object.hasOwn(JSON.parse(legacySetStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0],'muscleClassificationSnapshot'),false);

const historicalDirtySet={id:'historical-dirty-set',setNumber:1,measurementMode:'reps',reps:8,weight:50,durationSeconds:60,distanceMeters:1000,customLegacyField:'preserve'};
const historicalNativeSession={id:'historical-native-session',date:'2026-06-22',status:'en progreso',currentExerciseIndex:0,routine:{name:'Legacy'},exercises:[{id:'historical-native-exercise',exerciseId:'press-banca',name:'Press de banca',muscle:'Pecho',sets:[historicalDirtySet]}]};
const {context:historicalNativeContext,store:historicalNativeStore}=createContext({protocolo_0_100_workout_sessions_v1:JSON.stringify([historicalNativeSession])});
const incomingHistoricalNative=structuredClone(historicalNativeSession);
incomingHistoricalNative.exercises[0].sets.push({id:'native-new-cleaned',setNumber:2,measurementMode:'reps',reps:7,weight:52.5,durationSeconds:60,distanceMeters:1000});
assert.equal(historicalNativeContext.WORKOUT_FEATURES.importWidgetStateFromAndroid({lastNativeMutationAt:'2026-06-22T12:00:00.000Z',lastNativeMutationSource:'android-widget-direct',workoutSession:incomingHistoricalNative}),true);
const historicalNativeSets=JSON.parse(historicalNativeStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0].sets;
assert.deepEqual(historicalNativeSets[0],historicalDirtySet,'Una escritura nativa distinta no debe reescribir un set histórico intacto');
assert.deepEqual({durationSeconds:historicalNativeSets[1].durationSeconds,distanceMeters:historicalNativeSets[1].distanceMeters,paceSecondsPerKm:historicalNativeSets[1].paceSecondsPerKm},{durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0});
const replacementSession={id:'replacement-session',date:'2026-06-22',status:'finalizado',routine:{name:'Compartida'},exercises:[{id:'replacement-exercise',exerciseId:'press-banca',name:'Press de banca',sets:[{id:'replacement-set',measurementMode:'reps',reps:8,weight:60,durationSeconds:60,distanceMeters:1000}]}]};
const replaced=historicalNativeContext.WORKOUT_FEATURES.replaceSessionPayload(replacementSession);
assert.deepEqual({durationSeconds:replaced.session.exercises[0].sets[0].durationSeconds,distanceMeters:replaced.session.exercises[0].sets[0].distanceMeters,paceSecondsPerKm:replaced.session.exercises[0].sets[0].paceSecondsPerKm},{durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0});

const {context: poundsContext,store:poundsStore}=createContext({
  protocolo_0_100_gym_settings_v1:JSON.stringify({unit:'lb'})
});
const poundsWorkout=poundsContext.WORKOUT_FEATURES;
const poundsExercise=poundsWorkout.planForDate('2026-06-22').exercises[1];
const poundsSaved=poundsWorkout.saveQuickSetPayload({date:'2026-06-22',exerciseId:poundsExercise.id,reps:8,weight:132.5});
assert.equal(poundsSaved.ok,true);
assert.ok(Math.abs(poundsSaved.set.weight-60.1)<0.02,'Las libras deben persistirse como kg canónicos');
assert.equal(poundsWorkout.getQuickWorkoutState({date:'2026-06-22',exerciseId:poundsExercise.id}).currentSets[0].weight,132.5);
poundsWorkout.updateGymSettings({unit:'kg'});
assert.equal(poundsWorkout.getQuickWorkoutState({date:'2026-06-22',exerciseId:poundsExercise.id}).currentSets[0].weight,60);
assert.ok(Math.abs(JSON.parse(poundsStore.get(poundsWorkout.keys.workoutSessions))[0].exercises[1].sets[0].weight-60.1)<0.02);

const nativeExercise = {...workout.planForDate('2026-06-22').exercises[1], sets: [{
  id: 'set_android_test',
  setNumber: 1,
  reps: 8,
  weight: 60,
  durationSeconds: 60,
  distanceMeters: 1000,
  bodyweight: false,
  savedAt: '2026-06-22T12:00:00.000Z',
  volume: 480
}]};
const nativeFirstExercise = {...workout.planForDate('2026-06-22').exercises[0], sets: []};
const nativeSession = {
  id: 'workout_android_test',
  date: '2026-06-22',
  dayKey: 'monday',
  weekday: 'Lunes',
  routine: {name: 'Torso A', exercises: []},
  startedAt: '2026-06-22T11:55:00.000Z',
  status: 'en progreso',
  currentExerciseIndex: 0,
  exercises: [nativeFirstExercise, nativeExercise],
  summary: {totalSets: 1, totalVolume: 480}
};
assert.equal(workout.importWidgetStateFromAndroid({
  schemaVersion: 2,
  date: '2026-06-22',
  currentExerciseId: nativeFirstExercise.id,
  lastNativeMutationAt: '2026-06-22T12:00:00.000Z',
  lastNativeMutationSource: 'android-widget-direct',
  workoutSession: nativeSession,
  exerciseHistory: {}
}), true);
assert.equal(JSON.parse(store.get(workout.keys.workoutSessions))[0].id, 'workout_android_test');
const nativeImportedSet=JSON.parse(store.get(workout.keys.workoutSessions))[0].exercises[1].sets[0];
assert.deepEqual({reps:nativeImportedSet.reps,durationSeconds:nativeImportedSet.durationSeconds,distanceMeters:nativeImportedSet.distanceMeters,paceSecondsPerKm:nativeImportedSet.paceSecondsPerKm},{reps:8,durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0});
assert.equal(JSON.parse(store.get(workout.keys.exerciseHistory))['press-banca'].lastWeight, 60);
assert.equal(workout.adoptNativeWorkoutSelection({state:{sessionId:nativeSession.id,exerciseId:nativeExercise.id}}),true);
assert.equal(workout.getQuickWorkoutState({date:'2026-06-22'}).currentExerciseId,nativeExercise.id);
assert.equal(workout.adoptNativeWorkoutSelection({state:{sessionId:'other-session',exerciseId:nativeFirstExercise.id}}),false);

const nativeMutation={id:'11111111-1111-4111-8111-111111111111',type:'save_set',sessionId:'native-queue-session',exerciseId:'press-banca',setId:'native-queue-set',privateImportState:'pending',payload:{date:'2026-06-22',dayKey:'monday',weekday:'Lunes',routine:{name:'Torso A'},startedAt:'2026-06-22T13:00:00.000Z',currentExerciseIndex:0,exercise:{id:'press-native',exerciseId:'press-banca',name:'Press de banca',muscle:'Pecho'},set:{id:'native-queue-set',setNumber:1,reps:8,weight:70,weightKg:70,durationSeconds:60,distanceMeters:1000,measurementMode:'reps',loadMode:'total',equipmentId:'machine',setType:'working',completed:true}}};
const nativeAcks=[];context.AndroidBridge={acknowledgeNativeWorkoutMutation:(...args)=>{nativeAcks.push(args);return true;}};
const firstNativeImport=await workout.importNativeWorkoutMutationsFromAndroid({schemaVersion:1,mutations:[nativeMutation]});
assert.equal(firstNativeImport.ok,true);assert.equal(firstNativeImport.imported,1);
const secondNativeImport=await workout.importNativeWorkoutMutationsFromAndroid({schemaVersion:1,mutations:[nativeMutation]});
assert.equal(secondNativeImport.ok,true);assert.equal(secondNativeImport.duplicates,1);
const nativeQueuedSession=JSON.parse(store.get(workout.keys.workoutSessions)).find(item=>item.id==='native-queue-session');
assert.equal(nativeQueuedSession.exercises[0].sets.length,1);assert.equal(nativeQueuedSession.exercises[0].sets[0].id,'native-queue-set');
assert.deepEqual({durationSeconds:nativeQueuedSession.exercises[0].sets[0].durationSeconds,distanceMeters:nativeQueuedSession.exercises[0].sets[0].distanceMeters,paceSecondsPerKm:nativeQueuedSession.exercises[0].sets[0].paceSecondsPerKm},{durationSeconds:0,distanceMeters:0,paceSecondsPerKm:0});
assert.equal(JSON.parse(store.get(workout.keys.exerciseHistory))['press-banca'].lastWeight,70);
assert.deepEqual(nativeAcks.map(item=>item[1]),['imported','imported']);
const {context:failedNativeContext,store:failedNativeStore}=createContext();const failedAcks=[];
failedNativeContext.APP_REPOSITORIES={workout:{replace:async()=>({ok:false,error:{message:'quota'}})}};
failedNativeContext.AndroidBridge={acknowledgeNativeWorkoutMutation:(...args)=>{failedAcks.push(args);return true;}};
const failedNativeImport=await failedNativeContext.WORKOUT_FEATURES.importNativeWorkoutMutationsFromAndroid({schemaVersion:1,mutations:[nativeMutation]});
assert.equal(failedNativeImport.ok,false);assert.equal(failedNativeStore.get(failedNativeContext.WORKOUT_FEATURES.keys.workoutSessions),'[]');assert.equal(failedAcks[0][1],'error');

const customPlan = {monday: {dayKey: 'monday', weekday: 'Lunes', name: 'Rutina propia', type: 'workout', muscles: ['Test'], exercises: []}};
const {context: customContext} = createContext({
  protocolo_0_100_weekly_workout_plan_v1: JSON.stringify(customPlan)
});
assert.equal(customContext.WORKOUT_FEATURES.planForDate('2026-06-22').name, 'Rutina propia');

const legacyLibrary=[
  {id:'press-banca',name:'Banca editada',aliases:['mi banca'],group:'Pectoral propio',type:'peso libre',unit:'kg',notes:'nota personal'},
  {id:'custom-face-pull',name:'Face pull',aliases:['facepull'],group:'Hombro',type:'polea',unit:'kg',custom:true,origin:'custom'}
];
const historical=[{id:'old',date:'2025-01-01',exercises:[{exerciseId:'press-banca',name:'Nombre histórico',sets:[]}]}];
const {context: migrationContext,store:migrationStore}=createContext({
  protocolo_0_100_exercise_library_v1:JSON.stringify(legacyLibrary),
  protocolo_0_100_workout_sessions_v1:JSON.stringify(historical)
});
const migratedLibrary=migrationContext.WORKOUT_FEATURES.getExerciseLibrary();
assert.equal(migratedLibrary.find(exercise=>exercise.id==='press-banca').name,'Banca editada');
assert.ok(migratedLibrary.find(exercise=>exercise.id==='press-banca').aliases.includes('press banca'));
assert.deepEqual(Array.from(migratedLibrary.find(exercise=>exercise.id==='press-banca').primaryMuscles),['chest']);
assert.ok(migratedLibrary.find(exercise=>exercise.id==='press-banca').secondaryMuscles.includes('triceps'));
assert.ok(migratedLibrary.find(exercise=>exercise.id==='press-banca').legacyPrimaryMuscles.includes('Pectoral propio'));
assert.deepEqual(Array.from(migratedLibrary.find(exercise=>exercise.id==='dominadas').primaryMuscles),['lats']);
assert.equal(migratedLibrary.filter(exercise=>exercise.name==='Face pull').length,1);
assert.deepEqual(Array.from(migratedLibrary.find(exercise=>exercise.name==='Face pull').primaryMuscles),['other']);
assert.equal(migratedLibrary.find(exercise=>exercise.name==='Face pull').classificationStatus,'needs-review');
assert.equal(migratedLibrary.find(exercise=>exercise.name==='Face pull').classificationConfidence,'unknown');
assert.equal(migratedLibrary.some(exercise=>exercise.id==='tibial-anterior'),true);
assert.equal(JSON.parse(migrationStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0].name,'Nombre histórico');
assert.equal(JSON.parse(migrationStore.get('protocolo_0_100_exercise_library_meta_v1')).libraryVersion,migrationContext.WORKOUT_FEATURES.EXERCISE_LIBRARY_VERSION);

const {context: rankContext,store:rankStore}=createContext({},'2026-08-10');
for(const date of ['2026-07-13','2026-07-20','2026-07-27','2026-08-03','2026-08-10']) rankContext.WORKOUT_RANKING.recordExerciseUse({exerciseId:'press-banca',date,dayKey:'monday',routineName:'Torso A'});
rankContext.WORKOUT_RANKING.recordExerciseUse({exerciseId:'curl-martillo',date:'2026-08-04',dayKey:'tuesday',routineName:'Extra'});
const rankedMonday=rankContext.WORKOUT_FEATURES.rankExercisesForContext({date:'2026-08-10',currentPlan:{name:'Lunes libre',exercises:[]}});
assert.ok(rankedMonday.items.findIndex(item=>item.exerciseId==='press-banca')<rankedMonday.items.findIndex(item=>item.exerciseId==='curl-martillo'));
assert.equal(rankedMonday.items.find(item=>item.exerciseId==='curl-martillo').weekdayUses,0);
const rankedPlan=rankContext.WORKOUT_FEATURES.rankExercisesForContext({date:'2026-08-10',currentPlan:rankContext.WORKOUT_FEATURES.defaultWeeklyPlan.monday});
assert.equal(rankedPlan.groups[0].label,'Rutina de hoy');
assert.ok(rankedPlan.groups[0].items.some(item=>item.exerciseId==='peck-deck'));
assert.ok(rankStore.get('protocolo_0_100_exercise_preferences_v1'));

const {context: anomalyContext}=createContext({},'2026-08-10');
const anomalyWorkout=anomalyContext.WORKOUT_FEATURES,anomalyExercise=anomalyWorkout.getQuickWorkoutState({date:'2026-08-10'}).currentExerciseId;
for(const weight of [60,60,62.5,62.5])assert.equal(anomalyWorkout.saveQuickSetPayload({date:'2026-08-10',exerciseId:anomalyExercise,reps:8,weight}).ok,true);
const reviewRequired=anomalyWorkout.saveQuickSetPayload({date:'2026-08-10',exerciseId:anomalyExercise,reps:8,weight:140});
assert.equal(reviewRequired.reason,'confirmation-required');
assert.ok(reviewRequired.analysis.issues.some(issue=>issue.code==='possible-unit-error'||issue.code==='load-jump'));
const reviewed=anomalyWorkout.saveQuickSetPayload({date:'2026-08-10',exerciseId:anomalyExercise,reps:8,weight:140,anomalyDecision:'exclude-progression'});
assert.equal(reviewed.ok,true);assert.equal(reviewed.set.anomalyReview.status,'excluded');assert.equal(reviewed.set.excludeFromRecords,true);assert.equal(reviewed.set.excludeFromProgression,true);

const baselineNativeSets=[60,60,62.5,62.5].map((weight,index)=>({id:`native-base-${index}`,setNumber:index+1,reps:8,weight,weightKg:weight,measurementMode:'reps',loadMode:'total',equipmentId:'barbell-20',setType:'working',completed:true}));
const baselineNativeSession={id:'native-anomaly-session',date:'2026-08-10',status:'en progreso',currentExerciseIndex:0,routine:{name:'Torso A'},exercises:[{id:'press-current',exerciseId:'press-banca',name:'Press de banca',muscle:'Pecho',sets:baselineNativeSets}]};
const {context:nativeAnomalyContext,store:nativeAnomalyStore}=createContext({protocolo_0_100_workout_sessions_v1:JSON.stringify([baselineNativeSession])},'2026-08-10');
const importedNative={...baselineNativeSession,exercises:[{...baselineNativeSession.exercises[0],sets:[...baselineNativeSets,{id:'native-suspicious',setNumber:5,reps:8,weight:140,weightKg:140,measurementMode:'reps',loadMode:'total',equipmentId:'barbell-20',setType:'working',completed:true}]}]};
assert.equal(nativeAnomalyContext.WORKOUT_FEATURES.importWidgetStateFromAndroid({lastNativeMutationAt:'2026-08-10T12:00:00.000Z',lastNativeMutationSource:'android-widget-direct',workoutSession:importedNative}),true);
const pendingNative=JSON.parse(nativeAnomalyStore.get('protocolo_0_100_workout_sessions_v1'))[0].exercises[0].sets.at(-1);
assert.equal(pendingNative.anomalyReview.status,'pending');assert.equal(pendingNative.excludeFromRecords,true);assert.equal(pendingNative.excludeFromProgression,true);
const correctedNative=nativeAnomalyContext.WORKOUT_FEATURES.updateQuickSetPayload({date:'2026-08-10',exerciseId:'press-current',setId:'native-suspicious',reps:8,weight:65});
assert.equal(correctedNative.ok,true);assert.equal(correctedNative.set.anomalyReview,undefined);assert.equal(correctedNative.set.excludeFromRecords,false);assert.equal(correctedNative.set.excludeFromProgression,false);

console.log('Workout features correcto: plan semanal, widget, series, anomalias, ajustes rapidos y preferencias UX.');
