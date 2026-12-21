package com.protocolo.cien;

import static org.junit.Assert.*;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class WorkoutInvalidProjectionTest {
    private JSONObject invalid() throws Exception {
        return new JSONObject().put("status", "invalid-data").put("type", "unavailable")
                .put("nativeRevision", 17).put("workoutSession", JSONObject.NULL)
                .put("exercises", new JSONArray()).put("currentExerciseId", "")
                .put("quickLog", new JSONObject().put("reps", 0).put("weight", 0));
    }

    private void rejectsWithoutMutation(String... actions) throws Exception {
        for (String action : actions) {
            JSONObject state = invalid();
            String before = state.toString();
            assertEquals(action, "invalid-context", WorkoutWidgetUpdateService.applyDirectAction(null, state, action));
            WorkoutQuickActionReducer.Result result = WorkoutQuickActionReducer.rejectInvalidContext(state);
            assertNotNull(result);
            assertEquals("rejected", result.status);
            assertEquals("invalid-context", result.code);
            assertEquals("INVALID_PAYLOAD", result.errorCode);
            assertEquals(17, result.revision);
            assertEquals(before, state.toString());
        }
    }

    @Test public void invalidRepsCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_REPS_UP, MainActivity.ACTION_WIDGET_REPS_DOWN);
    }
    @Test public void invalidWeightCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_WEIGHT_UP, MainActivity.ACTION_WIDGET_WEIGHT_DOWN,
                MainActivity.ACTION_WIDGET_WEIGHT_FAST_UP, MainActivity.ACTION_WIDGET_WEIGHT_FAST_DOWN,
                MainActivity.ACTION_WIDGET_TOGGLE_WEIGHT_STEP);
    }
    @Test public void invalidSaveAndCompletionCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_SAVE_SET, MainActivity.ACTION_WIDGET_COMPLETE_TIME_SET,
                MainActivity.ACTION_WIDGET_COMPLETE_DISTANCE_SET);
    }
    @Test public void invalidRepeatAndUndoCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_REPEAT_LAST, MainActivity.ACTION_WIDGET_UNDO_LAST_SET);
    }
    @Test public void invalidPreviousAndNextCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_PREVIOUS_EXERCISE, MainActivity.ACTION_WIDGET_NEXT_EXERCISE);
    }
    @Test public void invalidSelectCannotMutate() throws Exception {
        rejectsWithoutMutation(MainActivity.ACTION_WIDGET_SELECT_EXERCISE);
    }
    @Test public void invalidRenderIgnoresStaleControlState() throws Exception {
        JSONObject json = invalid().put("routineName", "NO DEBE FILTRARSE").put("currentExerciseName", "OLD EXERCISE");
        WorkoutWidgetUpdateService.WidgetState state = WorkoutWidgetUpdateService.WidgetState.fromJson(json);
        state.applyNativeControl(new JSONObject().put("undoUntilEpochMs", Long.MAX_VALUE)
                .put("featureFlags", new JSONObject().put("nativeRestTimer", true)));
        assertTrue(state.invalidData);
        assertFalse(state.canUndo);
        assertFalse(state.timerEnabled);
        assertEquals("", state.currentExerciseId);
        assertEquals("", state.currentExerciseName);
        assertFalse(state.actionStatus.contains("Guardar"));
        assertFalse(state.title.contains("NO DEBE"));
    }

    private JSONObject planned() throws Exception {
        JSONObject exercise = new JSONObject().put("id", "press").put("exerciseId", "press")
                .put("name", "Press").put("muscle", "Pecho").put("sets", new JSONArray());
        return new JSONObject().put("status", "sin iniciar").put("type", "workout")
                .put("date", "2026-09-07").put("routineName", "Torso A").put("muscles", new JSONArray().put("Pecho"))
                .put("exercises", new JSONArray().put(exercise)).put("currentExerciseId", "press")
                .put("featureFlags", new JSONObject().put("nativeWorkoutControlsV1", false));
    }
    @Test public void plannedWithoutSessionStillStartsAndSaves() throws Exception {
        JSONObject state = planned();
        assertNull(WorkoutQuickActionReducer.rejectInvalidContext(state));
        assertEquals("saved", WorkoutWidgetUpdateService.applyDirectAction(null, state, MainActivity.ACTION_WIDGET_SAVE_SET));
        JSONObject session = state.getJSONObject("workoutSession");
        assertEquals("Torso A", session.getJSONObject("routine").getString("name"));
        assertEquals(1, session.getJSONArray("exercises").getJSONObject(0).getJSONArray("sets").length());
    }
    @Test public void activeSessionStillAdjustsAndSaves() throws Exception {
        JSONObject state = planned();
        WorkoutWidgetUpdateService.applyDirectAction(null, state, MainActivity.ACTION_WIDGET_REPS_UP);
        String id = state.getJSONObject("workoutSession").getString("id");
        assertEquals("saved", WorkoutWidgetUpdateService.applyDirectAction(null, state, MainActivity.ACTION_WIDGET_SAVE_SET));
        assertEquals(id, state.getJSONObject("workoutSession").getString("id"));
        assertEquals(9, state.getJSONObject("workoutSession").getJSONArray("exercises").getJSONObject(0).getJSONArray("sets").getJSONObject(0).getInt("reps"));
    }
    @Test public void restKeepsExistingSemantics() throws Exception {
        JSONObject state = planned().put("type", "rest").put("exercises", new JSONArray());
        assertNull(WorkoutQuickActionReducer.rejectInvalidContext(state));
        assertEquals("rest-day", WorkoutWidgetUpdateService.applyDirectAction(null, state, MainActivity.ACTION_WIDGET_SAVE_SET));
        assertFalse(state.has("workoutSession"));
    }
    @Test public void validEmptyIsNotCorruption() throws Exception {
        JSONObject state = planned().put("exercises", new JSONArray()).put("status", "en progreso")
                .put("workoutSession", new JSONObject().put("id", "empty").put("status", "en progreso").put("exercises", new JSONArray()));
        assertFalse(WorkoutWidgetUpdateService.hasInvalidData(state));
        assertNull(WorkoutQuickActionReducer.rejectInvalidContext(state));
        assertEquals("missing-context", WorkoutWidgetUpdateService.applyDirectAction(null, state, MainActivity.ACTION_WIDGET_SAVE_SET));
        assertEquals("empty", state.getJSONObject("workoutSession").getString("id"));
    }
    @Test public void errorRecoveryChangesLayoutIdentityInEverySize() throws Exception {
        int[] layouts = {R.layout.widget_workout_compact, R.layout.widget_workout_standard, R.layout.widget_workout_expanded};
        for (int kind = 1; kind <= 3; kind++) {
            WorkoutWidgetUpdateService.WidgetState valid = WorkoutWidgetUpdateService.WidgetState.fromJson(planned());
            WorkoutWidgetUpdateService.WidgetState error = WorkoutWidgetUpdateService.WidgetState.fromJson(invalid());
            WorkoutWidgetUpdateService.WidgetState recovered = WorkoutWidgetUpdateService.WidgetState.fromJson(planned());
            int before = WorkoutWidgetUpdateService.widgetLayout(kind, valid.invalidData);
            int blocked = WorkoutWidgetUpdateService.widgetLayout(kind, error.invalidData);
            int after = WorkoutWidgetUpdateService.widgetLayout(kind, recovered.invalidData);
            assertEquals(layouts[kind - 1], before);
            assertNotEquals(before, blocked);
            assertNotEquals(blocked, after);
            assertEquals(before, after);
        }
    }
}
