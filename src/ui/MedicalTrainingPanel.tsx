import { useState } from 'react';
import { MEDICAL_LICENSE_CODE, MEDICAL_SPECIALTIES, MEDICAL_TRAINING_INSTITUTIONS } from '../data/education/medicalTraining.ts';
import type { GameState } from '../domain/index.ts';
import { hasActiveMedicalLicense, hasMedicalDegree } from '../engine/education/medicalResidency.ts';

interface MedicalTrainingPanelProps {
  state: GameState;
  onAction: (moduleId: string, actionId: string, cost: number, payload?: Record<string, unknown>) => void;
  onBrowseJob: (occupationId: string) => void;
}

export function MedicalTrainingPanel({ state, onAction, onBrowseJob }: MedicalTrainingPanelProps) {
  const [institutionId, setInstitutionId] = useState<string>(MEDICAL_TRAINING_INSTITUTIONS[0]!.id);
  if (!hasMedicalDegree(state)) return null;

  const institution = MEDICAL_TRAINING_INSTITUTIONS.find((entry) => entry.id === institutionId)!;
  const progress = state.education.medicalResidency;
  const activeSpecialty = MEDICAL_SPECIALTIES.find((entry) => entry.id === progress?.specialtyId);
  const trainingInstitution = MEDICAL_TRAINING_INSTITUTIONS.find((entry) => entry.id === progress?.institutionId);
  const canTrain = hasActiveMedicalLicense(state);
  const codes = new Set(Object.values(state.education.credentials).filter((c) => c.status === 'active').map((c) => c.code));
  const finished = MEDICAL_SPECIALTIES.filter((s) => codes.has(s.trainingCode) || codes.has(s.boardCode));
  const visibleSpecialties = MEDICAL_SPECIALTIES.filter((s) =>
    institution.specialtyIds.includes(s.id) && !codes.has(s.trainingCode) && !codes.has(s.boardCode),
  );
  const buttonStyle = 'rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-left text-xs font-semibold text-sky-900 disabled:opacity-50 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-100';

  return (
    <section className="space-y-2 rounded-xl border border-sky-200 bg-white p-3 text-sm dark:border-sky-800 dark:bg-slate-900">
      <h3 className="font-bold text-sky-800 dark:text-sky-200">แพทย์ประจำบ้านและวุฒิบัตรเฉพาะทาง</h3>
      {!canTrain && (
        <button
          type="button"
          className={buttonStyle}
          onClick={() => onAction('career', 'issue_or_renew_license', 1, { licenseCode: MEDICAL_LICENSE_CODE })}
        >
          สอบหรือต่ออายุใบประกอบวิชาชีพเวชกรรม
        </button>
      )}
      {progress && activeSpecialty && trainingInstitution ? (
        <div className="space-y-2">
          <p>{activeSpecialty.nameTH} · {trainingInstitution.nameTH} · {progress.yearsCompleted}/{activeSpecialty.years} ปี</p>
          {!canTrain && <p>การฝึกหยุดชั่วคราวจนกว่าใบประกอบวิชาชีพเวชกรรมจะกลับมาใช้งานได้</p>}
          <button
            type="button"
            className={buttonStyle}
            onClick={() => {
              if (window.confirm('ออกจากการฝึกและละทิ้งความคืบหน้าของสาขานี้หรือไม่?')) {
                onAction('education', 'leave_medical_residency', 0);
              }
            }}
          >
            ออกจากการฝึกอบรม
          </button>
        </div>
      ) : canTrain && (
        state.education.enrolledProgramIds.length ? (
          <p>สมัครฝึกอบรมได้หลังจบหรือออกจากหลักสูตรปัจจุบัน</p>
        ) : (
          <>
            <label className="block text-xs font-semibold">
              สถาบันฝึกอบรมแพทย์ประจำบ้าน
              <select
                value={institutionId}
                onChange={(e) => setInstitutionId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800"
              >
                {MEDICAL_TRAINING_INSTITUTIONS.map((entry) => <option key={entry.id} value={entry.id}>{entry.nameTH}</option>)}
              </select>
            </label>
            <p className="text-xs text-slate-600 dark:text-slate-300">รายการฝึกอบรมเป็นการจำลองตามกลุ่มสถาบัน</p>
            <div className="grid max-h-60 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {visibleSpecialties.map((specialty) => (
                <button
                  type="button"
                  key={specialty.id}
                  className={buttonStyle}
                  onClick={() => onAction('education', 'start_medical_residency', 0, { specialtyId: specialty.id, institutionId })}
                >
                  {specialty.nameTH} · ฝึก {specialty.years} ปี
                </button>
              ))}
            </div>
          </>
        )
      )}
      {finished.map((specialty) => (
        <div key={specialty.id} className="flex flex-wrap items-center gap-2">
          <span>{specialty.nameTH}</span>
          {codes.has(specialty.boardCode) ? (
            <button type="button" className={buttonStyle} onClick={() => onBrowseJob(specialty.occupationId)}>
              ดูงาน{specialty.jobTH}
            </button>
          ) : (
            <button
              type="button"
              className={buttonStyle}
              disabled={!canTrain}
              onClick={() => onAction('career', 'issue_or_renew_license', 1, { licenseCode: specialty.boardCode })}
            >
              สอบวุฒิบัตรสาขา{specialty.nameTH}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
