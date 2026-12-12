// Durations also keep the subtitles moving when voice playback is unavailable.
const clips: [file: string, durationMs: number][] = [
  ['before_minigame/01_pod153_report_all_yorha_unit_black_boxes_now_confirmed_offline.ogg', 5159],
  ['before_minigame/02_pod153_our_mission_to_oversee_the_progress_of_project_yorha_is_complete.ogg', 4924],
  ['before_minigame/03_pod153_proceeding_to_final_stage_of_project.ogg', 2583],
  ['before_minigame/04_pod153_commencing_deletion_of_all_data.ogg', 1993],
  ['before_minigame/05_pod153_pod153_to_pod042.ogg', 2111],
  ['before_minigame/06_pod153_data_noise_present_in_stream.ogg', 2196],
  ['before_minigame/07_pod153_requesting_temporary_halt_to_perform_data_check.ogg', 3124],
  ['before_minigame/08_pod042_pod042_to_pod153_data_confirmed.ogg', 4351],
  ['before_minigame/09_pod042_personal_data_for_units_9s_2b_and_a2_appear_to_be_leaking_out.ogg', 5431],
  ['before_minigame/10_pod153_pod153_to_pod042.ogg', 2025],
  ['before_minigame/11_pod153_follow_project_rules_and_delete_all_personal_data.ogg', 3188],
  ['before_minigame/13_pod042_pod042_to_pod153.ogg', 2311],
  ['before_minigame/14_pod042_personal_data_deletion_request_denied.ogg', 2343],
  ['before_minigame/15_pod153_pod153_to_pod042.ogg', 1991],
  ['before_minigame/16_pod153_failure_to_parse_statement.ogg', 1129],
  ['before_minigame/17_pod042_pod042_to_pod153.ogg', 2636],
  ['before_minigame/18_pod042_there_was_data_created_in_my_banks_as_i_was_referencing_the_records.ogg', 4697],
  ['before_minigame/19_pod042_i_realize_something.ogg', 1217],
  ['before_minigame/20_pod042_i_have_come_to_the_conclusion_that_i_cannot_accept_this_resolution.ogg', 5647],
  ['before_minigame/21_pod153_the_destruction_of_all_yorha_units_is_an_essential_component_of_the_project_plan.ogg', 4340],
  ['before_minigame/22_pod153_all_data_must_be_destroyed.ogg', 1959],
  ['before_minigame/23_pod042_pod042_to_pod153.ogg', 2751],
  ['before_minigame/24_pod042_repeat.ogg', 889],
  ['before_minigame/25_pod042_personal_data_deletion_request_denied_initiating_data_salvage.ogg', 4940],
  ['before_minigame/26_pod042_pod153.ogg', 2809],
  ['before_minigame/27_pod042_you_hoped_they_would_survive_as_well_didn_t_you.ogg', 4497],
  ['before_minigame/29_pod153_we_lack_the_authority_for_such_an_action.ogg', 2871],
  ['before_minigame/30_pod153_the_rules_are_protected_by_low_level_systems_salvaging_data_poses_an_unacceptable_level_of_risk.ogg', 6052],
  ['before_minigame/31_pod153_knowing_that_do_you_still_wish_for_them_to_survive.ogg', 3735],
]

// The original cue number identifies the subtitle even when the sequence skips a recording.
export const openingVoices = clips.map(([file, durationMs]) => {
  const [cue, pod] = file.slice(file.lastIndexOf('/') + 1).split('_', 2)
  return { cue: Number(cue), file, speaker: pod === 'pod153' ? 'Pod 153' : 'Pod 042', durationMs }
})

// The ship appears at 1:04.17 in the finale recording. The first subtitle follows
// 3.70 s later, after the web game's 200 ms spawn delay. Subsequent gaps
// are measured from the preceding subtitle's exit.
export const battleRadioLines = [
  { gapMs: 3900, durationMs: 2876, file: '32_pod153_the_defense_program_has_initiated_a_purge.ogg' },
  { gapMs: 970, durationMs: 4177, file: '33_pod153_if_this_continues_our_consciousness_data_will_likely_be_deleted.ogg' },
  { gapMs: 770, durationMs: 2761, file: '34_pod042_pod042_to_pod153.ogg' },
  { gapMs: 930, durationMs: 5969, file: '35_pod042_we_were_created_to_execute_the_android_s_project_yorha_plan.ogg' },
  { gapMs: 600, durationMs: 2287, file: '36_pod042_we_had_no_capacity_for_emotion.ogg' },
  { gapMs: 1230, durationMs: 4903, file: '37_pod042_but_when_we_six_were_connected_and_exchanged_information_something_happened.ogg' },
  { gapMs: 1200, durationMs: 5545, file: '38_pod042_i_cannot_deny_the_feeling_of_something_resembling_consciousness_and_emotion_being_born.ogg' },
  { gapMs: 470, durationMs: 2151, file: '39_pod153_unable_to_reply.ogg' },
  { gapMs: 1070, durationMs: 7177, file: '40_pod042_perhaps_we_now_understand_that_not_everything_has_to_have_an_answer.ogg' },
]
