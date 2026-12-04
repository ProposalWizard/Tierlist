/** Every story file in this folder except the kit man's (arcBook.ts imports that one itself).
 *  One line per file; tests/star/lifeArcs.mts fails if a JSON file here is missing from this list.
 *  A to Z. The order no longer decides who starts first: a book with rarity tiers draws its next
 *  story fairly each moment (arcs.ts, story stages 28 Nov 2026). */
import type { LifeArc } from "../../types";
import a_after_the_casino from "./after-the-casino.json";
import a_bar_for_breakfast from "./bar-for-breakfast.json";
import a_bins_and_bottles from "./bins-and-bottles.json";
import a_brothers_trial from "./brothers-trial.json";
import a_chairmans_dinner from "./chairmans-dinner.json";
import a_coaching_badges from "./coaching-badges.json";
import a_dads_last_note from "./dads-last-note.json";
import a_dads_last_shift from "./dads-last-shift.json";
import a_dads_notes from "./dads-notes.json";
import a_deadline_day from "./deadline-day.json";
import a_derby_week from "./derby-week.json";
import a_dont_post_me from "./dont-post-me.json";
import a_free_kick_duty from "./free-kick-duty.json";
import a_grandads_teammate from "./grandads-teammate.json";
import a_grass_at_the_rec from "./grass-at-the-rec.json";
import a_head_tennis from "./head-tennis.json";
import a_her_birthday from "./her-birthday.json";
import a_her_charity_game from "./her-charity-game.json";
import a_her_coaching_badge from "./her-coaching-badge.json";
import a_her_job from "./her-job.json";
import a_her_shop from "./her-shop.json";
import a_her_sisters_wedding from "./her-sisters-wedding.json";
import a_her_song from "./her-song.json";
import a_his_boots from "./his-boots.json";
import a_his_dads_ticket from "./his-dads-ticket.json";
import a_his_last_season from "./his-last-season.json";
import a_his_mates_tickets from "./his-mates-tickets.json";
import a_his_old_club from "./his-old-club.json";
import a_keep_ups from "./keep-ups.json";
import a_kid_in_digs from "./kid-in-digs.json";
import a_left_back from "./left-back.json";
import a_legends_boots from "./legends-boots.json";
import a_mums_season_ticket from "./mums-season-ticket.json";
import a_the_old_club_room from "./the-old-club-room.json";
import a_next_door from "./next-door.json";
import a_number_nine from "./number-nine.json";
import a_on_commentary from "./on-commentary.json";
import a_pe_teacher from "./pe-teacher.json";
import a_play_through_it from "./play-through-it.json";
import a_players_player from "./players-player.json";
import a_released from "./released.json";
import a_roommates_phone from "./roommates-phone.json";
import a_row_f_again from "./row-f-again.json";
import a_season_two from "./season-two.json";
import a_she_grows_up from "./she-grows-up.json";
import a_ten_minutes from "./ten-minutes.json";
import a_the_academy_wall from "./the-academy-wall.json";
import a_the_advert from "./the-advert.json";
import a_the_agents_party from "./the-agents-party.json";
import a_the_alibi from "./the-alibi.json";
import a_the_ambassador from "./the-ambassador.json";
import a_the_ankle from "./the-ankle.json";
import a_the_anniversary_season from "./the-anniversary-season.json";
import a_the_aria from "./the-aria.json";
import a_the_armband from "./the-armband.json";
import a_the_assembly from "./the-assembly.json";
import a_the_bad_car from "./the-bad-car.json";
import a_the_ball_girl from "./the-ball-girl.json";
import a_the_ball_in_the_loft from "./the-ball-in-the-loft.json";
import a_the_balls_in_the_car from "./the-balls-in-the-car.json";
import a_the_banner from "./the-banner.json";
import a_the_best_man from "./the-best-man.json";
import a_the_big_screen from "./the-big-screen.json";
import a_the_bins from "./the-bins.json";
import a_the_birthday_card from "./the-birthday-card.json";
import a_the_boot_rooms_last_thursday from "./the-boot-rooms-last-thursday.json";
import a_the_boots_auction from "./the-boots-auction.json";
import a_the_boots_for_a_kid from "./the-boots-for-a-kid.json";
import a_the_bulb from "./the-bulb.json";
import a_the_bus from "./the-bus.json";
import a_the_cafe from "./the-cafe.json";
import a_the_cafe_and_the_van from "./the-cafe-and-the-van.json";
import a_the_call_up from "./the-call-up.json";
import a_the_canteen_dance from "./the-canteen-dance.json";
import a_the_car_park from "./the-car-park.json";
import a_the_caretaker from "./the-caretaker.json";
import a_the_centre_spot from "./the-centre-spot.json";
import a_the_chairmans_car from "./the-chairmans-car.json";
import a_the_chairmans_secret from "./the-chairmans-secret.json";
import a_the_chairmans_son from "./the-chairmans-son.json";
import a_the_charity_match from "./the-charity-match.json";
import a_the_charity_ref from "./the-charity-ref.json";
import a_the_checkout from "./the-checkout.json";
import a_the_chess_game from "./the-chess-game.json";
import a_the_chip_shop_special from "./the-chip-shop-special.json";
import a_the_christening from "./the-christening.json";
import a_the_christmas_lights from "./the-christmas-lights.json";
import a_the_clay_tray from "./the-clay-tray.json";
import a_the_clock from "./the-clock.json";
import a_the_coach_leaves from "./the-coach-leaves.json";
import a_the_coach_retires from "./the-coach-retires.json";
import a_the_coin from "./the-coin.json";
import a_the_collapse from "./the-collapse.json";
import a_the_column from "./the-column.json";
import a_the_contract_year from "./the-contract-year.json";
import a_the_court from "./the-court.json";
import a_the_crumble from "./the-crumble.json";
import a_the_cup_final_boot from "./the-cup-final-boot.json";
import a_the_curfew from "./the-curfew.json";
import a_the_dark_week from "./the-dark-week.json";
import a_the_delay from "./the-delay.json";
import a_the_derby_winner from "./the-derby-winner.json";
import a_the_documentary from "./the-documentary.json";
import a_the_driving_lessons from "./the-driving-lessons.json";
import a_the_envelope from "./the-envelope.json";
import a_the_envelope_inquiry from "./the-envelope-inquiry.json";
import a_the_ex from "./the-ex.json";
import a_the_fake_you from "./the-fake-you.json";
import a_the_fans_forum from "./the-fans-forum.json";
import a_the_farewell_lap from "./the-farewell-lap.json";
import a_the_fines_book from "./the-fines-book.json";
import a_the_fire_alarm from "./the-fire-alarm.json";
import a_the_first_session from "./the-first-session.json";
import a_the_first_wage from "./the-first-wage.json";
import a_the_fiver from "./the-fiver.json";
import a_the_flood from "./the-flood.json";
import a_the_flower from "./the-flower.json";
import a_the_food_bank from "./the-food-bank.json";
import a_the_fox from "./the-fox.json";
import a_the_gaffers_last_season from "./the-gaffers-last-season.json";
import a_the_gaffers_word from "./the-gaffers-word.json";
import a_the_godfather from "./the-godfather.json";
import a_the_golden_boot from "./the-golden-boot.json";
import a_the_golf_day from "./the-golf-day.json";
import a_the_grandsons_trial from "./the-grandsons-trial.json";
import a_the_grass from "./the-grass.json";
import a_the_groundsmans_dog from "./the-groundsmans-dog.json";
import a_the_groundsmans_goal from "./the-groundsmans-goal.json";
import a_the_group_chat from "./the-group-chat.json";
import a_the_guest_book from "./the-guest-book.json";
import a_the_gym_board from "./the-gym-board.json";
import a_the_haircut from "./the-haircut.json";
import a_the_hairdryer from "./the-hairdryer.json";
import a_the_hard_shoulder from "./the-hard-shoulder.json";
import a_the_head_shave from "./the-head-shave.json";
import a_the_hearing from "./the-hearing.json";
import a_the_heckler from "./the-heckler.json";
import a_the_highlighter from "./the-highlighter.json";
import a_the_hill from "./the-hill.json";
import a_the_hill_run from "./the-hill-run.json";
import a_the_ice_bath from "./the-ice-bath.json";
import a_the_investment from "./the-investment.json";
import a_the_karting from "./the-karting.json";
import a_the_kids_team from "./the-kids-team.json";
import a_the_kit_mans_goodbye from "./the-kit-mans-goodbye.json";
import a_the_kit_mans_job from "./the-kit-mans-job.json";
import a_the_kit_row from "./the-kit-row.json";
import a_the_knees from "./the-knees.json";
import a_the_laces from "./the-laces.json";
import a_the_lantern from "./the-lantern.json";
import a_the_lap from "./the-lap.json";
import a_the_last_away_trip from "./the-last-away-trip.json";
import a_the_last_contract from "./the-last-contract.json";
import a_the_last_contract_talk from "./the-last-contract-talk.json";
import a_the_last_highlighter from "./the-last-highlighter.json";
import a_the_last_ice_bath from "./the-last-ice-bath.json";
import a_the_last_number from "./the-last-number.json";
import a_the_last_penalty from "./the-last-penalty.json";
import a_the_last_year from "./the-last-year.json";
import a_the_letter_from_inside from "./the-letter-from-inside.json";
import a_the_lift from "./the-lift.json";
import a_the_lights from "./the-lights.json";
import a_the_loan_abroad from "./the-loan-abroad.json";
import a_the_loan_lad from "./the-loan-lad.json";
import a_the_long_read from "./the-long-read.json";
import a_the_long_way_back from "./the-long-way-back.json";
import a_the_lost_medal from "./the-lost-medal.json";
import a_the_lucky_scarf from "./the-lucky-scarf.json";
import a_the_man_from_the_number from "./the-man-from-the-number.json";
import a_the_mascot from "./the-mascot.json";
import a_the_match_ball from "./the-match-ball.json";
import a_the_move from "./the-move.json";
import a_the_national_armband from "./the-national-armband.json";
import a_the_neighbours_lad from "./the-neighbours-lad.json";
import a_the_nemesis from "./the-nemesis.json";
import a_the_new_boots from "./the-new-boots.json";
import a_the_new_menu from "./the-new-menu.json";
import a_the_new_signing from "./the-new-signing.json";
import a_the_night_out from "./the-night-out.json";
import a_the_number from "./the-number.json";
import a_the_other_agent from "./the-other-agent.json";
import a_the_other_knee from "./the-other-knee.json";
import a_the_other_you from "./the-other-you.json";
import a_the_own_goal from "./the-own-goal.json";
import a_the_parking_space from "./the-parking-space.json";
import a_the_passport from "./the-passport.json";
import a_the_penalty_taker from "./the-penalty-taker.json";
import a_the_petrol_station from "./the-petrol-station.json";
import a_the_phone_call from "./the-phone-call.json";
import a_the_phone_in from "./the-phone-in.json";
import a_the_photo from "./the-photo.json";
import a_the_pie from "./the-pie.json";
import a_the_pigeons from "./the-pigeons.json";
import a_the_pile_on from "./the-pile-on.json";
import a_the_podcast from "./the-podcast.json";
import a_the_pram_in_the_museum from "./the-pram-in-the-museum.json";
import a_the_pundit_offer from "./the-pundit-offer.json";
import a_the_quiet_lad from "./the-quiet-lad.json";
import a_the_quiz_night from "./the-quiz-night.json";
import a_the_race from "./the-race.json";
import a_the_reality_show from "./the-reality-show.json";
import a_the_rec from "./the-rec.json";
import a_the_red_card from "./the-red-card.json";
import a_the_ref_remembers from "./the-ref-remembers.json";
import a_the_referee from "./the-referee.json";
import a_the_referees_lad from "./the-referees-lad.json";
import a_the_referees_son from "./the-referees-son.json";
import a_the_reporter_and_the_agent from "./the-reporter-and-the-agent.json";
import a_the_reporters_book from "./the-reporters-book.json";
import a_the_reporters_patch from "./the-reporters-patch.json";
import a_the_reunion from "./the-reunion.json";
import a_the_road_back from "./the-road-back.json";
import a_the_scarf_man from "./the-scarf-man.json";
import a_the_scout from "./the-scout.json";
import a_the_scout_who_said_no from "./the-scout-who-said-no.json";
import a_the_shift from "./the-shift.json";
import a_the_shirt_swap from "./the-shirt-swap.json";
import a_the_shoot_at_mums from "./the-shoot-at-mums.json";
import a_the_sign from "./the-sign.json";
import a_the_signing_session from "./the-signing-session.json";
import a_the_signs from "./the-signs.json";
import a_the_silent_captain from "./the-silent-captain.json";
import a_the_snorer from "./the-snorer.json";
import a_the_snow from "./the-snow.json";
import a_the_sons_team from "./the-sons-team.json";
import a_the_spare_room from "./the-spare-room.json";
import a_the_stag_do from "./the-stag-do.json";
import a_the_standby_list from "./the-standby-list.json";
import a_the_statue from "./the-statue.json";
import a_the_stopped_watch from "./the-stopped-watch.json";
import a_the_stowaway from "./the-stowaway.json";
import a_the_stub from "./the-stub.json";
import a_the_superfan from "./the-superfan.json";
import a_the_swan from "./the-swan.json";
import a_the_sweet_tin from "./the-sweet-tin.json";
import a_the_swim from "./the-swim.json";
import a_the_tablets from "./the-tablets.json";
import a_the_tackle from "./the-tackle.json";
import a_the_tackled_mans_lad from "./the-tackled-mans-lad.json";
import a_the_tattoo from "./the-tattoo.json";
import a_the_tea_towel from "./the-tea-towel.json";
import a_the_team_photo from "./the-team-photo.json";
import a_the_team_sheet from "./the-team-sheet.json";
import a_the_team_sheet_poem from "./the-team-sheet-poem.json";
import a_the_testimonial from "./the-testimonial.json";
import a_the_title_race from "./the-title-race.json";
import a_the_tunnel from "./the-tunnel.json";
import a_the_under_nines from "./the-under-nines.json";
import a_the_van from "./the-van.json";
import a_the_vans_business from "./the-vans-business.json";
import a_the_wages from "./the-wages.json";
import a_the_walk from "./the-walk.json";
import a_the_walkout from "./the-walkout.json";
import a_the_wall from "./the-wall.json";
import a_the_watch from "./the-watch.json";
import a_the_wedding_party from "./the-wedding-party.json";
import a_the_wellbeing_day from "./the-wellbeing-day.json";
import a_the_whip_round from "./the-whip-round.json";
import a_the_white_rose from "./the-white-rose.json";
import a_the_wind_up_call from "./the-wind-up-call.json";
import a_the_woods from "./the-woods.json";
import a_the_wrong_coach from "./the-wrong-coach.json";
import a_the_wrong_like from "./the-wrong-like.json";
import a_the_young_lad from "./the-young-lad.json";
import a_the_young_reporter from "./the-young-reporter.json";
import a_tickets_for_the_street from "./tickets-for-the-street.json";
import a_two_old_enemies from "./two-old-enemies.json";
import a_two_old_men from "./two-old-men.json";
import a_unknown_number from "./unknown-number.json";
import a_unsettled from "./unsettled.json";
import a_wednesday_fives from "./wednesday-fives.json";
import a_your_first_coach from "./your-first-coach.json";
import a_your_grandad from "./your-grandad.json";
import a_your_last_derby from "./your-last-derby.json";
import a_your_number_on_his_back from "./your-number-on-his-back.json";

export const STORY_ARCS: LifeArc[] = [
  a_after_the_casino as unknown as LifeArc,
  a_bar_for_breakfast as unknown as LifeArc,
  a_bins_and_bottles as unknown as LifeArc,
  a_brothers_trial as unknown as LifeArc,
  a_chairmans_dinner as unknown as LifeArc,
  a_coaching_badges as unknown as LifeArc,
  a_dads_last_note as unknown as LifeArc,
  a_dads_last_shift as unknown as LifeArc,
  a_dads_notes as unknown as LifeArc,
  a_deadline_day as unknown as LifeArc,
  a_derby_week as unknown as LifeArc,
  a_dont_post_me as unknown as LifeArc,
  a_free_kick_duty as unknown as LifeArc,
  a_grandads_teammate as unknown as LifeArc,
  a_grass_at_the_rec as unknown as LifeArc,
  a_head_tennis as unknown as LifeArc,
  a_her_birthday as unknown as LifeArc,
  a_her_charity_game as unknown as LifeArc,
  a_her_coaching_badge as unknown as LifeArc,
  a_her_job as unknown as LifeArc,
  a_her_shop as unknown as LifeArc,
  a_her_sisters_wedding as unknown as LifeArc,
  a_her_song as unknown as LifeArc,
  a_his_boots as unknown as LifeArc,
  a_his_dads_ticket as unknown as LifeArc,
  a_his_last_season as unknown as LifeArc,
  a_his_mates_tickets as unknown as LifeArc,
  a_his_old_club as unknown as LifeArc,
  a_keep_ups as unknown as LifeArc,
  a_kid_in_digs as unknown as LifeArc,
  a_left_back as unknown as LifeArc,
  a_legends_boots as unknown as LifeArc,
  a_mums_season_ticket as unknown as LifeArc,
  a_next_door as unknown as LifeArc,
  a_number_nine as unknown as LifeArc,
  a_on_commentary as unknown as LifeArc,
  a_pe_teacher as unknown as LifeArc,
  a_play_through_it as unknown as LifeArc,
  a_players_player as unknown as LifeArc,
  a_released as unknown as LifeArc,
  a_roommates_phone as unknown as LifeArc,
  a_row_f_again as unknown as LifeArc,
  a_season_two as unknown as LifeArc,
  a_she_grows_up as unknown as LifeArc,
  a_ten_minutes as unknown as LifeArc,
  a_the_academy_wall as unknown as LifeArc,
  a_the_advert as unknown as LifeArc,
  a_the_agents_party as unknown as LifeArc,
  a_the_alibi as unknown as LifeArc,
  a_the_ambassador as unknown as LifeArc,
  a_the_ankle as unknown as LifeArc,
  a_the_anniversary_season as unknown as LifeArc,
  a_the_aria as unknown as LifeArc,
  a_the_armband as unknown as LifeArc,
  a_the_assembly as unknown as LifeArc,
  a_the_bad_car as unknown as LifeArc,
  a_the_ball_girl as unknown as LifeArc,
  a_the_ball_in_the_loft as unknown as LifeArc,
  a_the_balls_in_the_car as unknown as LifeArc,
  a_the_banner as unknown as LifeArc,
  a_the_best_man as unknown as LifeArc,
  a_the_big_screen as unknown as LifeArc,
  a_the_bins as unknown as LifeArc,
  a_the_birthday_card as unknown as LifeArc,
  a_the_boot_rooms_last_thursday as unknown as LifeArc,
  a_the_boots_auction as unknown as LifeArc,
  a_the_boots_for_a_kid as unknown as LifeArc,
  a_the_bulb as unknown as LifeArc,
  a_the_bus as unknown as LifeArc,
  a_the_cafe as unknown as LifeArc,
  a_the_cafe_and_the_van as unknown as LifeArc,
  a_the_call_up as unknown as LifeArc,
  a_the_canteen_dance as unknown as LifeArc,
  a_the_car_park as unknown as LifeArc,
  a_the_caretaker as unknown as LifeArc,
  a_the_centre_spot as unknown as LifeArc,
  a_the_chairmans_car as unknown as LifeArc,
  a_the_chairmans_secret as unknown as LifeArc,
  a_the_chairmans_son as unknown as LifeArc,
  a_the_charity_match as unknown as LifeArc,
  a_the_charity_ref as unknown as LifeArc,
  a_the_checkout as unknown as LifeArc,
  a_the_chess_game as unknown as LifeArc,
  a_the_chip_shop_special as unknown as LifeArc,
  a_the_christening as unknown as LifeArc,
  a_the_christmas_lights as unknown as LifeArc,
  a_the_clay_tray as unknown as LifeArc,
  a_the_clock as unknown as LifeArc,
  a_the_coach_leaves as unknown as LifeArc,
  a_the_coach_retires as unknown as LifeArc,
  a_the_coin as unknown as LifeArc,
  a_the_collapse as unknown as LifeArc,
  a_the_column as unknown as LifeArc,
  a_the_contract_year as unknown as LifeArc,
  a_the_court as unknown as LifeArc,
  a_the_crumble as unknown as LifeArc,
  a_the_cup_final_boot as unknown as LifeArc,
  a_the_curfew as unknown as LifeArc,
  a_the_dark_week as unknown as LifeArc,
  a_the_delay as unknown as LifeArc,
  a_the_derby_winner as unknown as LifeArc,
  a_the_documentary as unknown as LifeArc,
  a_the_driving_lessons as unknown as LifeArc,
  a_the_envelope as unknown as LifeArc,
  a_the_envelope_inquiry as unknown as LifeArc,
  a_the_ex as unknown as LifeArc,
  a_the_fake_you as unknown as LifeArc,
  a_the_fans_forum as unknown as LifeArc,
  a_the_farewell_lap as unknown as LifeArc,
  a_the_fines_book as unknown as LifeArc,
  a_the_fire_alarm as unknown as LifeArc,
  a_the_first_session as unknown as LifeArc,
  a_the_first_wage as unknown as LifeArc,
  a_the_fiver as unknown as LifeArc,
  a_the_flood as unknown as LifeArc,
  a_the_flower as unknown as LifeArc,
  a_the_food_bank as unknown as LifeArc,
  a_the_fox as unknown as LifeArc,
  a_the_gaffers_last_season as unknown as LifeArc,
  a_the_gaffers_word as unknown as LifeArc,
  a_the_godfather as unknown as LifeArc,
  a_the_golden_boot as unknown as LifeArc,
  a_the_golf_day as unknown as LifeArc,
  a_the_grandsons_trial as unknown as LifeArc,
  a_the_grass as unknown as LifeArc,
  a_the_groundsmans_dog as unknown as LifeArc,
  a_the_groundsmans_goal as unknown as LifeArc,
  a_the_group_chat as unknown as LifeArc,
  a_the_guest_book as unknown as LifeArc,
  a_the_gym_board as unknown as LifeArc,
  a_the_haircut as unknown as LifeArc,
  a_the_hairdryer as unknown as LifeArc,
  a_the_hard_shoulder as unknown as LifeArc,
  a_the_head_shave as unknown as LifeArc,
  a_the_hearing as unknown as LifeArc,
  a_the_heckler as unknown as LifeArc,
  a_the_highlighter as unknown as LifeArc,
  a_the_hill as unknown as LifeArc,
  a_the_hill_run as unknown as LifeArc,
  a_the_ice_bath as unknown as LifeArc,
  a_the_investment as unknown as LifeArc,
  a_the_karting as unknown as LifeArc,
  a_the_kids_team as unknown as LifeArc,
  a_the_kit_mans_goodbye as unknown as LifeArc,
  a_the_kit_mans_job as unknown as LifeArc,
  a_the_kit_row as unknown as LifeArc,
  a_the_knees as unknown as LifeArc,
  a_the_laces as unknown as LifeArc,
  a_the_lantern as unknown as LifeArc,
  a_the_lap as unknown as LifeArc,
  a_the_last_away_trip as unknown as LifeArc,
  a_the_last_contract as unknown as LifeArc,
  a_the_last_contract_talk as unknown as LifeArc,
  a_the_last_highlighter as unknown as LifeArc,
  a_the_last_ice_bath as unknown as LifeArc,
  a_the_last_number as unknown as LifeArc,
  a_the_last_penalty as unknown as LifeArc,
  a_the_last_year as unknown as LifeArc,
  a_the_letter_from_inside as unknown as LifeArc,
  a_the_lift as unknown as LifeArc,
  a_the_lights as unknown as LifeArc,
  a_the_loan_abroad as unknown as LifeArc,
  a_the_loan_lad as unknown as LifeArc,
  a_the_long_read as unknown as LifeArc,
  a_the_long_way_back as unknown as LifeArc,
  a_the_lost_medal as unknown as LifeArc,
  a_the_lucky_scarf as unknown as LifeArc,
  a_the_man_from_the_number as unknown as LifeArc,
  a_the_mascot as unknown as LifeArc,
  a_the_match_ball as unknown as LifeArc,
  a_the_move as unknown as LifeArc,
  a_the_national_armband as unknown as LifeArc,
  a_the_neighbours_lad as unknown as LifeArc,
  a_the_nemesis as unknown as LifeArc,
  a_the_new_boots as unknown as LifeArc,
  a_the_new_menu as unknown as LifeArc,
  a_the_new_signing as unknown as LifeArc,
  a_the_night_out as unknown as LifeArc,
  a_the_number as unknown as LifeArc,
  a_the_other_agent as unknown as LifeArc,
  a_the_other_knee as unknown as LifeArc,
  a_the_other_you as unknown as LifeArc,
  a_the_own_goal as unknown as LifeArc,
  a_the_parking_space as unknown as LifeArc,
  a_the_passport as unknown as LifeArc,
  a_the_penalty_taker as unknown as LifeArc,
  a_the_petrol_station as unknown as LifeArc,
  a_the_phone_call as unknown as LifeArc,
  a_the_phone_in as unknown as LifeArc,
  a_the_photo as unknown as LifeArc,
  a_the_pie as unknown as LifeArc,
  a_the_pigeons as unknown as LifeArc,
  a_the_pile_on as unknown as LifeArc,
  a_the_podcast as unknown as LifeArc,
  a_the_pram_in_the_museum as unknown as LifeArc,
  a_the_pundit_offer as unknown as LifeArc,
  a_the_quiet_lad as unknown as LifeArc,
  a_the_quiz_night as unknown as LifeArc,
  a_the_race as unknown as LifeArc,
  a_the_reality_show as unknown as LifeArc,
  a_the_rec as unknown as LifeArc,
  a_the_red_card as unknown as LifeArc,
  a_the_ref_remembers as unknown as LifeArc,
  a_the_referee as unknown as LifeArc,
  a_the_referees_lad as unknown as LifeArc,
  a_the_referees_son as unknown as LifeArc,
  a_the_reporter_and_the_agent as unknown as LifeArc,
  a_the_reporters_book as unknown as LifeArc,
  a_the_reporters_patch as unknown as LifeArc,
  a_the_reunion as unknown as LifeArc,
  a_the_road_back as unknown as LifeArc,
  a_the_scarf_man as unknown as LifeArc,
  a_the_scout as unknown as LifeArc,
  a_the_scout_who_said_no as unknown as LifeArc,
  a_the_shift as unknown as LifeArc,
  a_the_shirt_swap as unknown as LifeArc,
  a_the_shoot_at_mums as unknown as LifeArc,
  a_the_sign as unknown as LifeArc,
  a_the_signing_session as unknown as LifeArc,
  a_the_signs as unknown as LifeArc,
  a_the_silent_captain as unknown as LifeArc,
  a_the_snorer as unknown as LifeArc,
  a_the_snow as unknown as LifeArc,
  a_the_sons_team as unknown as LifeArc,
  a_the_spare_room as unknown as LifeArc,
  a_the_stag_do as unknown as LifeArc,
  a_the_standby_list as unknown as LifeArc,
  a_the_statue as unknown as LifeArc,
  a_the_stopped_watch as unknown as LifeArc,
  a_the_stowaway as unknown as LifeArc,
  a_the_stub as unknown as LifeArc,
  a_the_superfan as unknown as LifeArc,
  a_the_swan as unknown as LifeArc,
  a_the_sweet_tin as unknown as LifeArc,
  a_the_swim as unknown as LifeArc,
  a_the_tablets as unknown as LifeArc,
  a_the_tackle as unknown as LifeArc,
  a_the_tackled_mans_lad as unknown as LifeArc,
  a_the_tattoo as unknown as LifeArc,
  a_the_tea_towel as unknown as LifeArc,
  a_the_team_photo as unknown as LifeArc,
  a_the_team_sheet as unknown as LifeArc,
  a_the_team_sheet_poem as unknown as LifeArc,
  a_the_testimonial as unknown as LifeArc,
  a_the_title_race as unknown as LifeArc,
  a_the_tunnel as unknown as LifeArc,
  a_the_under_nines as unknown as LifeArc,
  a_the_van as unknown as LifeArc,
  a_the_vans_business as unknown as LifeArc,
  a_the_wages as unknown as LifeArc,
  a_the_walk as unknown as LifeArc,
  a_the_walkout as unknown as LifeArc,
  a_the_wall as unknown as LifeArc,
  a_the_watch as unknown as LifeArc,
  a_the_wedding_party as unknown as LifeArc,
  a_the_wellbeing_day as unknown as LifeArc,
  a_the_whip_round as unknown as LifeArc,
  a_the_white_rose as unknown as LifeArc,
  a_the_wind_up_call as unknown as LifeArc,
  a_the_woods as unknown as LifeArc,
  a_the_wrong_coach as unknown as LifeArc,
  a_the_wrong_like as unknown as LifeArc,
  a_the_young_lad as unknown as LifeArc,
  a_the_young_reporter as unknown as LifeArc,
  a_tickets_for_the_street as unknown as LifeArc,
  a_two_old_enemies as unknown as LifeArc,
  a_two_old_men as unknown as LifeArc,
  a_unknown_number as unknown as LifeArc,
  a_unsettled as unknown as LifeArc,
  a_wednesday_fives as unknown as LifeArc,
  a_your_first_coach as unknown as LifeArc,
  a_your_grandad as unknown as LifeArc,
  a_your_last_derby as unknown as LifeArc,
  a_your_number_on_his_back as unknown as LifeArc,
  a_the_old_club_room as unknown as LifeArc,
];
