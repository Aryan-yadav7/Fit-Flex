import React from "react";
import { WorkoutLogger } from "./WorkoutLogger";
import { RunningView } from "./RunningView";
import { PlateCalcView } from "./PlateCalcView";

export function TrainView({
  subTab,
  setSubTab,
  exercises,
  routines,
  draft,
  setDraft,
  onDataChanged,
  onGoToProfile,
  toast,
}) {
  return (
    <div className="stack-lg">
      <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
        <div className="segmented" role="tablist" aria-label="Training tools">
          {[
            ["workout", "Workout"],
            ["running", "Running"],
            ["plates", "Plate Calc"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={subTab === key ? "active" : ""}
              onClick={() => setSubTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "workout" && (
        <WorkoutLogger
          exercises={exercises}
          routines={routines}
          draft={draft}
          setDraft={setDraft}
          onSavedWorkout={onDataChanged}
          onGoToProfile={onGoToProfile}
          toast={toast}
        />
      )}
      {subTab === "running" && <RunningView onRunChanged={onDataChanged} toast={toast} />}
      {subTab === "plates" && <PlateCalcView />}
    </div>
  );
}
