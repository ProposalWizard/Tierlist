"use client";
import { resetTeamSwitchesOnce } from "@/lib/star/teamSwitches";
import { preloadRealMoments } from "@/lib/star/fhr/preloadRealMoments";
import { surelyNotAdmin } from "@/lib/useIsAdmin";
import { protectedClipIds } from "@/lib/star/goalLog";
import { favouriteClipIds, toggleFavourite } from "@/lib/star/favouriteGoals";
import { publishFavourites, unpublishFavourites } from "@/lib/star/favouriteGoalsStore";
import { leoUpdateOn, useLeoUpdate, leoUpdateLocal, adoptLeoUpdate, LEO_UPDATE_EVENT } from "@/lib/star/leoUpdate";
import { preloadScene } from "@/lib/star/three3d/perf";
import { homePreloadList, type PreloadPlace } from "@/lib/star/places/placeList";
import { installTapFeel } from "@/lib/star/tapFeel";
import { startPerfRecorder, perfScreen } from "@/lib/star/perfRecorder";
import { useUiLook, useUiVersionOrNull } from "@/lib/star/uiLook";
import { useUiSkin } from "@/lib/star/uiSkin";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "@/components/star/ui/pitchLook.css";
import "@/components/star/ui/flat.css";
import "@/components/star/ui/glassLook.css";
import "@/components/star/ui/readable.css";
import { freshItem } from "@/lib/star/fame";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { setToonYou, yourToonBody, yourToonHead } from "@/lib/star/style3d/toon/bodies";
import { setBallCard } from "@/lib/star/ballDesign";
import { yourHairLook3d, hairLookKey, withHairStarted, applyMirror } from "@/lib/star/barber";
import { skinToneHex, hairColourHex } from "@/lib/star/playerIdentity";
import type { CareerState, StarPhase, StarPlayer, MatchStats, Skills, Boot, OwnedItem, Horse, Fixture, GoalReplay, FarewellRecord } from "@/lib/star/types";
import { careerPenaltyRunup, careerFreeKickRunup, type PenaltyRunupId, type FreeKickRunupId } from "@/lib/star/runupStyles";
import { isOwnClub, canPlaceCompetitionBet, type CompetitionBet } from "@/lib/star/competitionBetting";
import { addRecentGoal, saveReplayToSlot, deleteSavedReplay } from "@/lib/star/goalReplays";
import { putClip, pruneClips } from "@/lib/star/goalClip/store";
import { warmVideoMaker } from "@/lib/star/goalClip/makeVideo";
import { premakeFeedVideos } from "@/lib/star/goalClip/premake";
import { setMediaUpdate } from "@/lib/star/media/updateFlags";
import type { GoalTrack } from "@/lib/star/goalClip/track";
import {
  saveCareer, clearCareer, saveStarPhase, loadStarPhase, saveCareerToCloud,
  clearCareerFromCloud, ANON_SCOPE, slotScope, listSaveSlots, saveActiveSlot,
  reconcileCareerLoad, resolveSaveClash, deferSaveClash, hasUnsyncedProgress, type SaveClash,
  syncSlotsFromCloud, cloudIsAheadOfDevice,
  peekSlotCareer, collectRetiredIntoHall, onSaveCorrected, accountSavesHere,
} from "@/lib/star/storage";
import { addToHall, loadHall, syncHall, hallEntryFor, type HallEntry } from "@/lib/star/hallOfFame";
import { hallRecordBook, freshHallRecords, hallChaseLine, lastCareerTargets, amount as hallAmount } from "@/lib/star/hallRecords";
import { createClient } from "@/lib/supabase/client";
import { PACKED_APP } from "@/lib/app/packed";
import { APP_SIGN_IN } from "@/lib/app/signInState";
import { appWelcomeDue } from "@/lib/app/welcome";
import { appPlace } from "@/lib/auth/signInPlaces";
import { appBackupOn } from "@/lib/app/signInState";
import { everyoneIsTeam, offlineDevPlayEnabled } from "@/lib/star/devMode";
import { openingSlot } from "@/lib/star/testCareerDoor";
// Guest accounts + ad landing pages (25 Oct 2026). All of it is off unless
// NEXT_PUBLIC_GUEST_ACCOUNTS=on: see lib/guest/config.ts.
import { guestAccountsOn, isGuestUser, noSignUpNeeded, playFirstOn } from "@/lib/guest/config";
// Play first (card C1, 28 Dec 2026): anybody plays before signing in, and signing in brings the careers along.
import { deviceGuestHere, guestCareersHere, startDeviceGuest } from "@/lib/guest/deviceGuest";
import { bringGuestCareersIn, guestCareersWaiting, type BroughtIn } from "@/lib/guest/bringIn";
import AccountRewards from "@/components/guest/AccountRewards";
import { noteUpgradeFinished } from "@/lib/guest/start";
import { takePendingCampaign, hasPendingCampaign, campaignPlayer, campaignDivision } from "@/lib/guest/campaignCareer";
import GuestSavePrompt from "@/components/guest/GuestSavePrompt";
import GuestPlayButton from "@/components/guest/GuestPlayButton";
import { mulberry32, sortLeague } from "@/lib/star/season";
import { trialComplete, startTrial, trialScore, noteReload } from "@/lib/star/trial";
import { trialOffers, clubsForDivision, SOURED_OFFER_SHARE, SOURED_PITCH, type ScoutOffer } from "@/lib/star/scoutOffers";
import { scoutedOfferForTrial, FIRST_CONTRACT_WAGE } from "@/lib/star/scoutedPlacement";
// ── The youth team, the reserves and the loan wildcard (lib/star/youth.ts) ──
// Added as new phases beside the existing ones; nothing in the phase machine
// below was reshaped for them.
import {
  youthTakerFor, youthWage, startYouthSpell, startLoanSpell, rollLoanWildcard,
  playYouthMatch, applyYouthWeek, readyForPromotion, promoteFromYouth,
  afterClubMatch, youthNotice, noticeTold, loanRecallOffer, endLoan,
} from "@/lib/star/youth";
import { withStandInSquads, swapInSquads, isStandIn } from "@/lib/star/standInSquads";
import { managerTalkFor, agreedWeeklyWage, weeklyToSeason, wageFloorFor, WAGE_TALKS_TIP } from "@/lib/star/signingTalk";
import { goalBonusFor, assistBonusFor } from "@/lib/star/economy";
import { makeIdentity, attachClub, makeInitialCareer, hasClub, creditMatchResult, simulateMissedFixture, awardLeagueTrophyIfWon, advanceSeason, behindPay, behindPayOfferDue, checkForContractOffer, markContractOfferUsed, seasonReviewCareer, awardsBeforeRollover } from "@/lib/star/careerFlow";
import { brandsOf, signOffer, declineOffer, askLonger, askEasier, counterPoach, walkAway, settleNegotiation, } from "@/lib/star/sponsorDeals";
import { renameHorse } from "@/lib/star/horse";
import { spendGoalieGo } from "@/lib/star/goaliePay";
import { addGardenXp, applyRide } from "@/lib/star/gardenLevels";
import { driveToTrainingOn } from "@/lib/star/drive3d/careerFlag";
import { getPostMatchReactionsEnabled } from "@/lib/star/postMatchPrefs";
import { selectionFor } from "@/lib/star/selection";
import { setPieceDuties } from "@/lib/star/setPieces";
import { devInfoOn, setRivalTicks } from "@/lib/star/matchDayPrefs";
import { nearestRivals } from "@/lib/star/liveScores";
import { simulateOwnMatch } from "@/lib/star/simMatch";
import { gymSkillBonus } from "@/lib/star/gym/effect";
import { gymBack } from "@/lib/star/gym/homeGym";
import { doorRoute as streetDoorRoute, type StreetArrive } from "@/lib/star/street3d/plan";
import { opponentMatchStrength } from "@/lib/star/matchInputs";
import { nextFixtureFor, fixtureLabel, nationOf, leaguePosition } from "@/lib/star/competitions";
import { currentRound, lastSixteenIndex } from "@/lib/star/cups";
import { currentTie } from "@/lib/star/euro";
import { type RoundupStage } from "@/components/star/KnockoutRoundup";
import { knockoutRoundupFor } from "@/lib/star/knockoutView";
import { fixtureDateLabel, fixtureWeekday, divisionOf, leagueNameFor, seasonStartYear, type CareerDivision } from "@/lib/star/calendar";
import { forcedMoveOffers, mustMove } from "@/lib/star/relegationOffers";
import { loadLineup, saveLineup, fetchSharedLineups, type SavedLineup } from "@/lib/star/lineupStore";
import { refreshXpConfig } from "@/lib/star/xpStore";
import { DEFAULT_FORMATION, formationOf, type Role } from "@/lib/star/formations";
import { aisleFor, type StyleGroup } from "@/lib/star/lifestyleLevels";
import { spendAction, rest, canAct, projectedEnergy, startNewWeek, trainingLeft, spendTrainingSession } from "@/lib/star/week";
import { passTime, sleepClock } from "@/lib/star/life/clock";
import { withInvite } from "@/lib/star/life/dayPlan";
import { applyThing } from "@/lib/star/life/houseActs";
import { acceptOffer, type TransferOffer } from "@/lib/star/transfers";
import { clearAfterWindow, requestOf } from "@/lib/star/transferRequest";
import { windowInterest, withRecall, withAgreedWage, markWalkedAway } from "@/lib/star/transferInterest";
import { retirementCheck, retire } from "@/lib/star/retirement";
import { type PressQuestion, type PressOption } from "@/lib/star/media";
import type { MonthAward } from "@/lib/star/potm";
import { generateForMatch, generateForInternational, generateForCallUp, generateForCareer, generateForLeagueWeek, generateForBoardroomSale, generateForRollover, hasFreshMedia, toggleLike, applyGoalOfMonthBoost, voteGoalOfMonth } from "@/lib/star/media/feed";
import { skipTo, type SkipTarget } from "@/lib/star/devSkip";
import { markGodMode, withGodMode } from "@/lib/star/godMode";
import { moveToClub, squadPlayerFromHit, addToSquad, removeFromSquad, setDevStart, type PlayerSearchHit } from "@/lib/star/devTeam";
import { computeSeasonAwardStats } from "@/lib/star/seasonAwards";
import { fetchRealSquad, shouldUpgradeSquad, mergeSquadStats, refreshSquadPhotos, squadAfterFetch } from "@/lib/star/realSquad";
import { knowPeople } from "@/lib/star/people/known";
import { realLooksReady } from "@/lib/star/realLooks";
import { fetchLeagueSquads, mergeLeagueSquadStats, shouldUpgradeLeagueSquads, syncLeagueStrengthFromSquads, fetchFreeAgents, reconcileExternalSquads, isRealFetch, refreshLeagueSquadPhotos, relabelOutOfPosition, withoutPlayersElsewhere, addFullRoster } from "@/lib/star/leagueSquads";
import { ageFetchedForCareer, ageOwnFetchedForCareer } from "@/lib/star/worldAgeing";
import { hydrateSquads } from "@/lib/star/squadSaveCodec";
import { externalClubsFor } from "@/lib/star/clubs";
import { conditionsFor } from "@/lib/star/weather";
import { matchPlace } from "@/lib/star/matchGround";
import { matchConditions } from "@/lib/star/matchWeather";
import { matchTodFor } from "@/lib/star/style3d/matchTod";
import { ovationLook } from "@/lib/star/ovationLook";
import {
  farewellSides, farewellCareer, farewellFixture, farewellDuties, farewellRecordFrom, farewellSkipped, farewellSeed,
  FAREWELL_OFF_AT, type FarewellSides,
} from "@/lib/star/farewell";
import { applyEffects, type Dilemma, type DilemmaEffect } from "@/lib/star/dilemmas";
import { checkNewAchievements } from "@/lib/star/achievements";
import { earnedBetween, addSeasonRecords, type EarnPop } from "@/lib/star/earnPops";
// The unlock chain a new career walks (Harry, 1 Oct 2026, P13-P40).
import { nextPop, earlyDays, newThingDue, markNewThing, addAchCards, type Turn as PopTurn } from "@/lib/star/homeQueue";
import { needsYou, barBadges, needsInput, homeWindowLine, type NeedId } from "@/lib/star/needsYou";
import { openFrom as navOpenFrom, backFrom as navBackFrom, backLabelFor, settingsSpotOk, underSettings, shopPhaseFor, ROOT_PHASES, type NavEntry, type NavSpot } from "@/lib/star/navReturn";
import { keepsHouseFromGarden, houseBack } from "@/lib/star/home3d/houseBack";
import { isStory, storyBeat, ackBeat, beatText, trainingDayOn, trainingDayLeft, recordTrainingDayDrill, TRAINING_DAY, type Beat } from "@/lib/star/story";
import { storyPersonLook } from "@/lib/star/storyPeople";
import { isOpen, hasSeen, markSeen, recordDrill, drillMessageDue, recordLeagueVisit, recordFirstMatch, recordBossMeeting, recordPhoneBought, lockHint, installApp, appInstalled, appIsNew, newAppCount, markAppOpened, LOCK_HINT, pendingAnnouncements, markAnnounced, nextStep, slotQuestionDue, setBottomLeft, bottomLeft, gameFirst, managerTalkDue, phoneShortfall, phoneStepLine, DRILLS_TO_OPEN_SHOP, gardenGiftDue, giveGarden, casinoShut, appLock } from "@/lib/star/unlocks";
import { gardenGiftText } from "@/lib/star/gardenGift";
import { applyGameGain } from "@/lib/star/relationshipGame";
import { mechanicGuideDue, mechanicDef, type Mechanic } from "@/lib/star/mechanics";
import { AchievementPop, UnlockChallenges, LockedPage, StoryBeatPop, UnlockPop, AchievementToasts, SlotQuestion, type StepGo, type StarStep } from "@/components/star/UnlockChain";

/** Pop-up cards for achievement ids. */
function achievementCards(ids: string[]): { label: string; description: string }[] {
  return ids.flatMap((id) => { const a = ACHIEVEMENTS.find((x) => x.id === id); return a ? [{ label: a.label, description: a.description }] : []; });
}
import { DrillIntroOff, DrillTutorial, DrillHelpButton } from "@/components/star/TrainingIntro";
import { ACHIEVEMENTS } from "@/lib/star/achievements";
import EnergyBackToast from "@/components/star/EnergyBackToast";
import PointerTour from "@/components/star/PointerTour";
import ManagerChat from "@/components/star/ManagerChat";
import { withLiveOpponents } from "@/lib/star/opponentStrength";
import { signingNews, newsForMatch, rivalNews, caughtNews, type BreakingNews as News } from "@/lib/star/breakingNews";
import { setPieceTalkDue, markSetPieceTold } from "@/lib/star/setPieceTalk";
import { welcomeTour, LEAGUE_TOUR, leagueTour, FIRST_GAME_TOUR, shopTour, HELP_TOURS, TRAINING_TOUR, LEVEL_TOUR, ONE_MORE_DRILL_TOUR, bossTour, BOSS_MEETING_TOUR, relationsTour, PHONE_TOUR, REACTIONS_TOUR, stepTour, trainingDayTour, STORY_SHOP_TOUR, type HelpScreen, type TourStep } from "@/lib/star/tours";
import { computeStarRating, growthMultiplier } from "@/lib/star/rating";
import { sfx } from "@/lib/star/sfx";
import { setMusicScene, clearMusicScene } from "@/lib/star/gameMusic";
import { careerScene } from "@/lib/star/musicMoments";
import { getTuning } from "@/lib/star/tuningStore";
import { starsNow, starStatus, matchStarPoints, withStars, starGain, starTitle } from "@/lib/star/starPoints";
import { clubTheme } from "@/components/star/ui";
import { POSITION_NAMES, matchdayFor, opponentStartingXI } from "@/lib/star/teamsheet";
import DashboardShell, { type NavTab } from "@/components/star/DashboardShell";
import DashboardStats from "@/components/star/DashboardStats";
// Swipe home screens — Stats · Home · Training (v0.15 item 34).
import MainBar from "@/components/star/MainBar";
import { reportBlankScreen } from "@/lib/star/blankScreen";
import SoundAsk from "@/components/star/SoundAsk";
import { noteBroke, notePlaying, noteScreen } from "@/lib/star/problemReport";
import SwipeBack from "@/components/star/SwipeBack";
import SwipePages from "@/components/star/SwipePages";
import HomeHub, { daysToNext } from "@/components/star/HomeHub";
import TopHud, { StarPassSheet, type HudScreen } from "@/components/star/ui/TopHud";
import GameBar from "@/components/star/ui/GameBar";
import { PHONE_SEEN_EVENT, phoneUnreadCount } from "@/lib/star/phoneUnread";
import ShopPage from "@/components/star/ShopPage";
import HousePhone, { phone3dCan, preloadPhone3d, type PhoneGlass } from "@/components/star/HousePhone";
import RelationsPage from "@/components/star/RelationsPage";
import LifeScreen from "@/components/star/LifeScreen";
import PitchScope from "@/components/star/ui/PitchScope";
import { wearsOld } from "@/lib/star/screenLooks";
import SkillsScreen, { TRAINING_ENERGY_COST } from "@/components/star/SkillsScreen";
import { applyLevelResult, starsOf } from "@/lib/star/trainingLevels";
import CanvasMatch from "@/components/star/CanvasMatch";
import PcMatchLayout from "@/components/star/PcMatchLayout";
// The loading screens (Harry, 27 Nov 2026: "must match the section you're going into"): components/star/loading.
import LoadingCurtain from "@/components/star/loading/LoadingCurtain";
import BootScreen from "@/components/star/loading/BootScreen";
import { transitionsOn } from "@/lib/star/transitions/flag";
import { canSkip, introStage, nextIntroChange, type IntroClock, type IntroStage } from "@/lib/star/loading/intro";
import { introHolds, openIntroGate } from "@/lib/star/loading/introGate";
import { playTapCheer, prepareTapCheer } from "@/lib/star/loading/introCheer";
import type { LoadSection } from "@/lib/star/loading/pick";
import { setLoadContext } from "@/lib/star/loading/context";
import { curtainUp } from "@/lib/star/loading/state";
import CareerWait from "@/components/star/loading/CareerWait";
import { goldenBalls } from "@/lib/star/menu/mainMenu";
import { setCareerWait } from "@/lib/star/loading/careerWait";
import { noteOpeningKit, noteOpenings, openingNews, openingTold, pickOpening, useOpenings, type OpeningId } from "@/lib/star/loading/openings";
import OpeningUnlocked from "@/components/star/OpeningUnlocked";
import { programmeFor } from "@/lib/star/loading/programme";
/** A lazy screen's waiting cover: its section's loading screen, from the tap (the place carries the same one on). */
const loadingCover = (section: LoadSection) => () => <LoadingCurtain section={section} loading />;
import { careerBuildUp } from "@/lib/star/leadInGen";
import { pressureForDivision } from "@/lib/star/pressure";
import PostMatch, { achievementToastDelay } from "@/components/star/PostMatch";
import { type DrawRound } from "@/components/star/CupDrawReveal";
import { shortClub } from "@/lib/star/media/grammar";
import { useMatchMark } from "@/lib/star/useMatchMark";
import { keepCopyThen } from "@/lib/star/keepCopyThen";
import { copyBeforeReplace, copyWays } from "@/lib/star/menu/replaceSave";
import MatchNotFinished from "@/components/star/MatchNotFinished";
import { buildBracket } from "@/lib/star/playOffBracket";
import { askConfirm } from "@/lib/star/askConfirm";
// THE MAIN MENU (28 Nov 2026, 14:05) replaces the old title (TitleScreen.tsx, kept in git) after the opening's "Tap to start".
import CareerMenu from "@/components/star/menu/career/CareerMenu";
import SignInScreen from "@/components/star/menu/SignInScreen";
import { titleScreenSkipped } from "@/lib/star/menu/titleSkip";
import StoreLanding from "@/components/star/shop2d/StoreLanding";
import { useShopLook } from "@/lib/star/shopLook";
import { addCoins } from "@/lib/star/store/career";
import { ownsAsGood, mineOf, afterBuying, KIB_CANS, kibCanPrice, kibCanEffectLabel, type KibCan } from "@/lib/star/shopData";

/** The dashboard KIB Cans card's own accent per tier — the same colour as
 *  the can's real photo (see shopData.ts's `color`), as a hex value rather
 *  than a Tailwind class so it can drive an inline border/background wash
 *  too, not just a token. */
const KIB_ACCENT: Record<KibCan["id"], { hex: string }> = {
  basic: { hex: "#fb923c" },
  premium: { hex: "#60a5fa" },
  elite: { hex: "#c084fc" },
};

import {
  buyStake, sellStake, topUpClubBudget, signPlayerForOwnedClub, sellPlayerFromOwnedClub, replaceManagerForOwnedClub,
  proposeSellPlayerVote, resolveSellPlayerVote, canOverruleClubVote, findSquadEntry, type SellPlayerVoteProposal,
  recordFailedManagerNegotiation,
} from "@/lib/star/investments";
import { OVERRULE_REPUTATION_COST } from "@/lib/star/voting";
import {
  setClubFormation, setClubKit, proposeKitVote, resolveKitVote, type ClubKit, type KitVoteProposal,
  proposePresidentVote, resolvePresidentVote, setPresidentWage, type PresidentVoteProposal,
  submitRecommendation, type RecommendationKind,
  haveASon, ageUpSonWithPotion, promoteSonToFirstTeam, transferSon,
  mergeClubs, setOwnedLineup,
  appointSelfCaptain, setTalisman, transferSelfTo,
} from "@/lib/star/clubPowers";
import { investInfluence, type GoverningBody } from "@/lib/star/governingBodies";
import { proposeRuleChangeVote, resolveRuleChangeVote, canOverruleRuleVote, type RuleChangeProposal, type RuleBook } from "@/lib/star/ruleBook";
import { bribeVote, rollCaught, applyGettingCaught, consequenceFor, blackMarketPrice, LAWYER_FEE } from "@/lib/star/corruption";
import { forceClubIntoPremierLeague } from "@/lib/star/forcedMovement";
import {
  proposeBodyPresidencyVote, resolveBodyPresidencyVote, canOverrulePresidencyVote,
  canStandForBodyPresidency, isBodyPresident, type PresidencyVoteProposal,
} from "@/lib/star/leadership";
import { createCompetition, playCompetitionToWinner, type NewCompetitionState } from "@/lib/star/newCompetition";
import { allInvestableClubs } from "@/lib/star/investments";
import { facilitiesFor, renameStadium, upgradeStadiumCapacity, upgradeTrainingGround, upgradeYouthAcademy } from "@/lib/star/facilities";
import { captainMomentDue } from "@/lib/star/managerMoments";
import { withOutfit } from "@/lib/star/home3d/outfits";
import { bootLookOf } from "@/lib/star/wearables";
import { HOME3D_IN_CAREER } from "@/lib/star/home3d/flag";
import { TEST_SLOT, setTestCareerOn, isTestCareer, everythingUnlocked, newTestCareer } from "@/lib/star/testCareer";
import { casinoHere } from "@/lib/star/casinoDevice";
import { useCasino3dLook, casino3dPossible } from "@/lib/star/casino3d/look";
import type { RelationshipKind } from "@/components/star/RelationshipMinigame";
import { type GameResult } from "@/components/star/relgames/RelationshipGame";
import { gamePlayedThisWeek } from "@/lib/star/relationships";
import { changeDealHappiness } from "@/lib/star/sponsorDeals";
import { useImmersiveMode } from "@/components/star/ImmersiveToggle";
import { setActiveFoot } from "@/lib/star/kickFoot";
import { lazyScreen, preloadScreens } from "@/lib/star/lazyScreen";
import { loadSprites } from "@/lib/star/sprites";
import { matchPlayersLook } from "@/lib/star/newLook";
import { rollCasinoScandal, takeCasinoVisitBets, casinoBanned, casinoBanWeeksLeft } from "@/lib/star/casinoScandal";
import { internationalCareer, nationKits, nationStrength } from "@/lib/star/international";
import { periodDue, decide, applyDecision, syncIntl } from "@/lib/star/intl/career";
import { WatchedScreen } from "@/components/star/IntlKit";
import YouthNotice from "@/components/star/YouthNotice";
import WatchedResult, { type WatchedMatch } from "@/components/star/WatchedResult";
import { whyOut } from "@/lib/star/missedMatch";
import CallUpScreen from "@/components/star/CallUpScreen";
import { tournamentDue, openTournament, applyTournament } from "@/lib/star/tournament";
import TournamentScreen from "@/components/star/TournamentScreen";
import { GAME_PATH } from "@/lib/star/gamePath";
import { MONEY_SIGN } from "@/lib/star/money";
import { storyModeHere } from "@/lib/star/storyMode/flag";

// ── Screens that download only when first opened (speed job D, 9 Oct 2026;
// lib/star/lazyScreen.ts). Home, the title screen and the match stay in the
// first download; everything else is fetched in the background after Home
// is up (LAZY_PRELOAD below), so it is already there when tapped. ──
const PhoneHome = lazyScreen(() => import("@/components/star/PhoneHome")); // the phone and its apps: the first one fetched once Home is up
const LegacyStarDevPage = lazyScreen(() => import("@/components/star/legacy/LegacyStarDevPage"));
const StatsTabs = lazyScreen(() => import("@/components/star/StatsTabs")); // fetched once Home is up
const GoalClipViewer = lazyScreen(() => import("@/components/star/GoalClipViewer"));
const CareersPage = lazyScreen(() => import("@/components/star/careers/CareersPage"));
const ClashAtLoad = lazyScreen(() => import("@/components/star/careers/MyCareers").then((m) => ({ default: m.ClashAtLoad })));
const AfterSignIn = lazyScreen(() => import("@/components/guest/AfterSignIn"));
const HallOfFame = lazyScreen(() => import("@/components/star/HallOfFame"));
/** Story mode ("Half Each"): its own mode with its own save; opened from the main menu, it never touches a career. */
const StoryMode = lazyScreen(() => import("@/components/star/storyMode/StoryMode")); // on the menu only while storyModeHere()
const CareerOverview = lazyScreen(() => import("@/components/star/CareerOverview"));
const ScoutOffers = lazyScreen(() => import("@/components/star/ScoutOffers"));
const NegotiationScreen = lazyScreen(() => import("@/components/star/NegotiationScreen"));
const ManagerTalk = lazyScreen(() => import("@/components/star/ManagerTalk"));
const YouthTeam = lazyScreen(() => import("@/components/star/YouthTeam"));
const LoanBrief = lazyScreen(() => import("@/components/star/LoanBrief"));
const SponsorsScreen = lazyScreen(() => import("@/components/star/SponsorsScreen"));
const PressConference = lazyScreen(() => import("@/components/star/PressConference"));
const TransferHub = lazyScreen(() => import("@/components/star/TransferHub"));
const RelegationMove = lazyScreen(() => import("@/components/star/RelegationMove"));
const TransferSigning = lazyScreen(() => import("@/components/star/TransferSigning"));
const VersusScreen = lazyScreen(() => import("@/components/star/VersusScreen"), { fallback: loadingCover("match") });
const ProfileSetup = lazyScreen(() => import("@/components/star/ProfileSetup"));
const TrialSequence = lazyScreen(() => import("@/components/star/TrialSequence"));
const FreeAgentShell = lazyScreen(() => import("@/components/star/FreeAgentShell"));
const TrialReward = lazyScreen(() => import("@/components/star/TrialReward"));
const LadderScreen = lazyScreen(() => import("@/components/star/LadderScreen"));
const SeasonAwardsScreen = lazyScreen(() => import("@/components/star/SeasonAwardsScreen"));
// The season awards as a night in a small hall, then the screen above (Leo, 22 Oct 2026).
const SeasonAwardsNight = lazyScreen(() => import("@/components/star/SeasonAwardsNight"), { fallback: loadingCover("awards") });
// "Your season": every goal of the season in one video (Leo, 22 Oct 2026).
const SeasonReel = lazyScreen(() => import("@/components/star/SeasonReel"));
const PotmWinModal = lazyScreen(() => import("@/components/star/PotmWinModal"));
const LineupIntro = lazyScreen(() => import("@/components/star/LineupIntro"), { fallback: loadingCover("match") });
const MatchWeek = lazyScreen(() => import("@/components/star/MatchWeek"));
const TrainingMinigame = lazyScreen(() => import("@/components/star/TrainingMinigame"));
const TrainingLevelSelect = lazyScreen(() => import("@/components/star/TrainingLevelSelect"));
const Match3DLayer = lazyScreen(() => import("@/components/star/Match3DLayer"), { fallback: loadingCover("match") });
const PlayOffRoundup = lazyScreen(() => import("@/components/star/PlayOffRoundup"));
const DeadlineDayRoundup = lazyScreen(() => import("@/components/star/DeadlineDayRoundup"));
const SettingsScreen = lazyScreen(() => import("@/components/star/SettingsScreen"));
const GlobalSettingsScreen = lazyScreen(() => import("@/components/star/GlobalSettingsScreen"));
const FaceEditorScreen = lazyScreen(() => import("@/components/star/FaceEditorScreen"));
const FakeFaceEditorScreen = lazyScreen(() => import("@/components/star/FakeFaceEditorScreen"));
const MediaFeed = lazyScreen(() => import("@/components/star/MediaFeed"));
const BallonDor = lazyScreen(() => import("@/components/star/BallonDor"));
// The Ballon d'Or night: the ceremony (New) or the screen above (Old) — Settings → Look.
const BallonDorNight = lazyScreen(() => import("@/components/star/BallonDorNight"), { fallback: loadingCover("ballon-dor") });
const Shop = lazyScreen(() => import("@/components/star/Shop"));
const MenuShop = lazyScreen(() => import("@/components/star/shop/MenuShop"));
const ShowroomShop = lazyScreen(() => import("@/components/star/shop2d/ShowroomShop"));
const Shop3D = lazyScreen(() => import("@/components/star/Shop3D"), { fallback: loadingCover("shop") });
const CareerStore = lazyScreen(() => import("@/components/star/store/CareerStore"));
const Casino = lazyScreen(() => import("@/components/star/Casino"));
const Investments = lazyScreen(() => import("@/components/star/Investments"));
const OwnershipScreen = lazyScreen(() => import("@/components/star/OwnershipScreen"));
const VoteCeremony = lazyScreen(() => import("@/components/star/VoteCeremony"));
const RuleBookScreen = lazyScreen(() => import("@/components/star/RuleBookScreen"));
const DilemmaModal = lazyScreen(() => import("@/components/star/DilemmaModal"));
// What the account paid for: loaded just after the first screen (size guard).
const PaidThings = lazyScreen(() => import("@/components/star/PaidThings"));
// Only when a story arrives: not in the first download (size guard).
// (While it downloads its own dark page covers Home: after a signing, Home used to show for a moment first.)
const NewsCover = () => <div aria-hidden data-news-cover className="fixed inset-0 z-[92] bg-[#070b12]" />;
const BreakingNews = lazyScreen(() => import("@/components/star/BreakingNews"), { fallback: () => <NewsCover /> });
const DailyGoal = lazyScreen(() => import("@/components/star/DailyGoal"), { fallback: loadingCover("training") });
const Garden3D = lazyScreen(() => import("@/components/star/Garden3D"), { fallback: loadingCover("garden") });
const Home3D = lazyScreen(() => import("@/components/star/Home3D"), { fallback: loadingCover("house") });
const Casino3D = lazyScreen(() => import("@/components/star/Casino3D"), { fallback: loadingCover("casino") });
const TrainingPitchScreen = lazyScreen(() => import("@/components/star/TrainingPitchScreen"));
const Training3D = lazyScreen(() => import("@/components/star/Training3D"), { fallback: loadingCover("training") });
const Gym3D = lazyScreen(() => import("@/components/star/Gym3D"), { fallback: loadingCover("gym") });
// The drive to training and the compound (driving phase 2, 28 Nov 2026): only while its setting is on (drive3d/careerFlag.ts).
const DriveToTraining = lazyScreen(() => import("@/components/star/DriveToTraining"), { fallback: loadingCover("drive") });
// a transition clip over a place while it loads (lib/star/transitions; Settings → "Transition clips", off by default)
const TransitionClip = lazyScreen(() => import("@/components/star/TransitionClip"));
const Street3D = lazyScreen(() => import("@/components/star/Street3D"), { fallback: loadingCover("street") });
const Barber3D = lazyScreen(() => import("@/components/star/Barber3D"), { fallback: loadingCover("street") });
const AdvertShoot = lazyScreen(() => import("@/components/star/relgames/AdvertShoot"));
const KnockoutRoundup = lazyScreen(() => import("@/components/star/KnockoutRoundup"));
const CupDrawReveal = lazyScreen(() => import("@/components/star/CupDrawReveal"));
const RelationshipGame = lazyScreen(() => import("@/components/star/relgames/RelationshipGame"));
const ShareLinkSheet = lazyScreen(() => import("@/components/star/LegendShare").then((m) => ({ default: m.ShareLinkSheet })));
const FinalSeasonNotice = lazyScreen(() => import("@/components/star/CareerEnd").then((m) => ({ default: m.FinalSeasonNotice })));
const FinalWhistle = lazyScreen(() => import("@/components/star/CareerEnd").then((m) => ({ default: m.FinalWhistle })));
const FarewellInvite = lazyScreen(() => import("@/components/star/Farewell").then((m) => ({ default: m.FarewellInvite })));
const FarewellResult = lazyScreen(() => import("@/components/star/Farewell").then((m) => ({ default: m.FarewellResult })));
const GuardOfHonour = lazyScreen(() => import("@/components/star/Farewell").then((m) => ({ default: m.GuardOfHonour })));
const StandingOvation = lazyScreen(() => import("@/components/star/Farewell").then((m) => ({ default: m.StandingOvation })));
const AchievementsScreen = lazyScreen(() => import("@/components/star/SecondaryScreens").then((m) => ({ default: m.AchievementsScreen })));
const TrophiesScreen = lazyScreen(() => import("@/components/star/SecondaryScreens").then((m) => ({ default: m.TrophiesScreen })));
const ReputationScreen = lazyScreen(() => import("@/components/star/SecondaryScreens").then((m) => ({ default: m.ReputationScreen })));
const ContractInOffice = lazyScreen(() => import("@/components/star/ManagerMoments").then((m) => ({ default: m.ContractInOffice })));
const ManagerNewsInOffice = lazyScreen(() => import("@/components/star/ManagerMoments").then((m) => ({ default: m.ManagerNewsInOffice })));
const CaptainInOffice = lazyScreen(() => import("@/components/star/ManagerMoments").then((m) => ({ default: m.CaptainInOffice })));

/** Background download order, most likely next first (the match's team
 *  sheets, the week, settings), the rare and the 3D rooms last. */
const LAZY_PRELOAD = [
  PhoneHome, VersusScreen, MatchWeek, LineupIntro, StarPassSheet, SettingsScreen, LadderScreen, MediaFeed, PressConference,
  TrainingLevelSelect, TrainingMinigame, TrainingPitchScreen, CupDrawReveal, KnockoutRoundup, PlayOffRoundup,
  DeadlineDayRoundup, SeasonAwardsScreen, SeasonAwardsNight, SeasonReel, BallonDor, BallonDorNight, PotmWinModal, DilemmaModal,
  MenuShop, ShowroomShop, Shop, CareerStore, AchievementsScreen, TrophiesScreen, ReputationScreen, SponsorsScreen,
  TransferHub, TransferSigning, RelegationMove, NegotiationScreen, LoanBrief, YouthTeam,
  ContractInOffice, ManagerNewsInOffice, CaptainInOffice, GlobalSettingsScreen, Casino, Investments,
  OwnershipScreen, VoteCeremony, RuleBookScreen, RelationshipGame, AdvertShoot, GoalClipViewer, HallOfFame,
  CareerOverview, FaceEditorScreen, FakeFaceEditorScreen, Match3DLayer, Home3D, Garden3D,
  Shop3D, Casino3D, Training3D, Gym3D, ProfileSetup, TrialSequence, FreeAgentShell, TrialReward, ManagerTalk,
  ScoutOffers, FinalSeasonNotice, FinalWhistle, FarewellInvite, FarewellResult, GuardOfHonour,
  StandingOvation, ShareLinkSheet,
];

/**
 * THE CLUBS THAT CAME IN, from the trial's own seed and final score.
 *
 * Lifted out of the scout-offers block so the manager conversation that now
 * comes BEFORE that screen can read exactly the same list — the two must
 * never disagree about who is interested. Regenerated rather than stored,
 * exactly as it was before: neither the seed nor the score can move once the
 * trial is over, so this is the same clubs every time it is called, and
 * storing them would be equivalent while re-rolling them would make this the
 * most farmable screen in the game.
 */
function offersForTrial(career: CareerState): ScoutOffer[] {
  if (!career.trial) return [];
  // The first trial no longer scores you onto a ladder: a scout has spotted
  // you, and you start at one club in the National League, North or South —
  // likelier the National League if you scored the shootout's final penalty
  // (Harry, 1 Oct 2026, P36/P63; lib/star/scoutedPlacement.ts). One offer,
  // seeded off the trial, so a reload lands at the same club. A free agent's
  // second look (trialsTaken > 1) still reads the old score ladder below.
  if ((career.trialsTaken ?? 1) <= 1) return [scoutedOfferForTrial(career.trial)];
  // A second look: at least one club, usually two (trialOffers, scoutOffers.ts —
  // Mikey: a trial no longer ends in the youth team or the free-agent life).
  return trialOffers(
    trialScore(career.trial),
    mulberry32(career.trial.seed ^ 0x5c0a7),
    // A second look is judged against a lower bar and a ladder shifted a
    // rung down — see ScoutContext (scoutOffers.ts) and `grantTrial`
    // (freeAgent.ts). `trialsTaken` is absent on a career that has only ever
    // had the trial it opened with, which reads as 1.
    { retrial: (career.trialsTaken ?? 1) > 1 },
  );
}

/**
 * Which club's manager sits you down.
 *
 * The man who watched you play. If the club you took the trial AT came in
 * for you, it is literally him — you were on his pitch. Otherwise it is
 * whoever made the strongest offer, whose scouts were there all afternoon.
 */
function talkingClubFor(career: CareerState, offers: ScoutOffer[]): ScoutOffer | null {
  if (!offers.length) return null;
  return offers.find(o => o.club === career.player.club) ?? offers[0];
}

/**
 * Where a finished trial goes.
 *
 * The manager's verdict first, whenever somebody actually came in and the
 * money has not already been settled; the newspaper otherwise. Written as
 * one function because three separate places route out of a finished trial
 * (the sequencer finishing, a reload landing on a finished trial, and the
 * talk itself falling through with nobody left to talk to) and they must
 * agree with each other.
 */
function afterTrialPhase(career: CareerState): StarPhase {
  if (career.agreedTerms) return "scout-offers";
  return offersForTrial(career).length ? "manager-talk" : "scout-offers";
}

/**
 * Which shell a career with NO CLUB belongs on, after a reload or on the way
 * back out of Settings.
 *
 * This used to be a straight "mid-trial or free agent". There are now two
 * real states in between those: the manager's verdict and the wage
 * negotiation, both of which happen while nobody has signed you yet.
 * Neither is in `RESUMABLE` (storage.ts), so a reload lands here — and
 * landing a player who was mid-conversation in the free-agent garden would
 * silently throw away every offer he had just earned. Both screens rebuild
 * themselves from the trial's own seed, so returning to them is exact
 * rather than a re-roll.
 */
function clublessPhaseFor(career: CareerState): StarPhase {
  if (career.trial && !trialComplete(career.trial)) return "trial-stages";
  if (!career.trial) return "free-agent";
  if (career.agreedTerms) return "scout-offers";
  return offersForTrial(career).length ? "manager-talk" : "free-agent";
}

/**
 * The offers as the newspaper should print them — with the wage you actually
 * shook hands on written over the one that club opened with.
 *
 * A wage of 0 is how a WALKOUT is recorded. Pushing a manager who has
 * already had enough is a real way to lose a contract, and the honest way to
 * show that is the club simply not being on the page any more.
 */
function offersWithAgreedTerms(career: CareerState, offers: ScoutOffer[]): ScoutOffer[] {
  const agreed = career.agreedTerms;
  if (!agreed) return offers;
  // A walkout from a save made before the club stopped walking away: that
  // club is off the paper. Never removes the last club — a trial always ends
  // with one.
  if (agreed.wage <= 0) {
    const rest = offers.filter(o => o.club !== agreed.club);
    return rest.length ? rest : offers;
  }
  return offers.map(o => (o.club === agreed.club
    ? { ...o, wage: agreed.wage, goalBonus: goalBonusFor(agreed.wage), assistBonus: assistBonusFor(agreed.wage), ...(agreed.soured ? { pitch: SOURED_PITCH } : {}) }
    : o));
}

/** The full-screen toggle used to be a fixed floating button, rendered here
 *  above every one of StarDevInner's phase-routed early returns. Reported
 *  directly as blocking the real Settings button on most phone screens —
 *  moved into Settings as a plain on/off switch instead (see
 *  ImmersiveToggle.tsx's own header and SettingsScreen.tsx's "Full Screen"
 *  section). `useImmersiveMode()` is still called once here, at this same
 *  outer level, so the fullscreen state itself survives every phase change
 *  underneath it — only the SWITCH that controls it moved, not the
 *  mechanism, which is why this wrapper still exists at all. */
function NewUiStarDevPage() {
  const immersive = useImmersiveMode();
  // The New UI's look: "pitch" adds one class that turns the career screens
  // green and chalk-lined (lib/star/uiLook.ts, pitchLook.css). Always on here —
  // the Old UI is a different page (see StarDevPage at the bottom).
  const look = useUiLook();
  // Harry, 1 Nov 2026: the Glass skin (default) sits on top of the pitch look (lib/star/uiSkin.ts, glassLook.css).
  const skin = useUiSkin();
  // No text highlighting while you drag and tap (Mikey, 28 Sep 2026: on PC
  // "the dragging feature does also do the same thing as highlighting
  // words"). Typing in a box still works — inputs keep their own selection.
  return (
    <div className={`select-none [&_input]:select-text [&_textarea]:select-text star-root ${pitchFont.variable} ${look === "pitch" ? "star-look-pitch" : ""}${look === "pitch" && skin === "glass" ? " star-skin-glass" : ""}`}>
      <StarDevInner immersive={immersive} />
    </div>
  );
}

/** Season and matches played: what makes a cloud save worth sending at once
 *  rather than within the minute (the save effect; 6 Nov 2026). */
function cloudMarkOf(c: CareerState): string {
  let played = 0;
  for (const f of c.fixtures ?? []) if (f.played) played++;
  return `${c.season}|${played}`;
}

function StarDevInner({ immersive }: { immersive: ReturnType<typeof useImmersiveMode> }) {
  const [career, setCareer] = useState<CareerState | null>(null);
  // Who is who, so a man has one face on every screen (lib/star/people/known.ts). Before anything below draws him.
  useMemo(() => {
    for (const s of career?.leagueSquads ?? []) knowPeople(s.players, s.club);
    knowPeople(career?.squad, career?.player.club);
    void realLooksReady();
  }, [career?.squad, career?.leagueSquads, career?.player.club]);
  // Fetch the other screens quietly once Home is up (lib/star/lazyScreen.ts).
  useEffect(() => preloadScreens([
    // The 3D phone's hand picture and the WebGL check first (two small pictures): the first Phone tap is instant (HousePhone.tsx).
    { preload: preloadPhone3d },
    StatsTabs,
    // The match's player sprite sheet, read and unpacked before kick-off
    // rather than on the first frame of the match (only with the 3D
    // players look, the only one that draws them).
    { preload: () => (matchPlayersLook() === "3d" ? loadSprites().then(() => {}) : Promise.resolve()) },
    ...LAZY_PRELOAD,
  ]), []);
  // Settings → Look → "Shop: New | Old" (lib/star/shopLook.ts).
  const shopLookNow = useShopLook();
  // New look: the Shop page has no front page any more (Harry, 9 Oct 2026: the
  // framed-card grid was "horrendous"). Every way into the shop opens the
  // Showroom, on the category you were last on (Cans first time).
  /** The app the phone opens on when Back returns to it from a screen that app opened (Relationships, K9). */
  const [phoneStart, setPhoneStart] = useState<string | null>(null);
  const lastShowroom = useRef<"shop-kib" | "shop-boots" | "shop-lifestyle">("shop-kib");
  // v0.25 item 4: the foot you kick with, for the trial and training (they
  // mount the engine without the save). Looks only — lib/star/kickFoot.ts.
  const careerFoot = career?.player.preferredFoot;
  useEffect(() => { setActiveFoot(careerFoot); }, [careerFoot]);
  // Every tap is felt on finger-down: press-in look + light haptic (lib/star/tapFeel.ts).
  useEffect(() => { installTapFeel(); }, []);
  // Goal pop-ups from other games: your nearest rivals, until you tick clubs yourself (Y11).
  useEffect(() => { setRivalTicks(career?.league?.length ? nearestRivals(career) : []); }, [career]);
  const [phase, setPhase] = useState<StarPhase>("profile-setup");
  const [activeNav, setActiveNav] = useState<NavTab | null>(null);
  // The last screens, for "Report a problem" (X37, lib/star/problemReport.ts).
  useEffect(() => { noteScreen(phase); }, [phase]);
  const [trainingTab, setTrainingTab] = useState<"training" | "life">("training");
  /** Swipe home screens: Stats (0) or Home (1); Training is the "skills"
   *  phase, see SwipePages below. */
  const [homePage, setHomePage] = useState<0 | 1 | 2>(1);
  // ── Back goes back (navigation round 1, lib/star/navReturn.ts): a screen
  // opened from the Phone, Relations, Stats, the Shop rail or the gear
  // returns there. The bar and the house still go straight to their place. ──
  const navStack = useRef<NavEntry[]>([]);
  const phaseNow = useRef<StarPhase>("profile-setup");
  phaseNow.current = phase;
  useEffect(() => { if (ROOT_PHASES.includes(phase)) navStack.current = []; if (phase !== "media") setPhoneStart(null); }, [phase]);
  // The speed recorder (lib/star/perfRecorder.ts): team accounts and ?fps=1 phones only; it files each sample under this screen.
  useEffect(() => { startPerfRecorder(); }, []);
  useEffect(() => { perfScreen(phase, activeNav); }, [phase, activeNav]);
  /** Put a remembered spot back on screen. */
  const restoreSpot = useCallback((spot: NavSpot) => {
    if (spot.homePage !== undefined) setHomePage(spot.homePage);
    if (spot.trainingTab) setTrainingTab(spot.trainingTab);
    setActiveNav((spot.nav ?? "home") as NavTab);
    // The Shop opens again on the shelf and the item you were looking at.
    if (spot.shop) { setMenuStart(spot.shop.cat === "cans" || spot.shop.cat === "boots" ? null : spot.shop.cat as StyleGroup); setShopFocus({ phase: spot.phase, id: spot.shop.id, level: spot.shop.level }); }
    setPhoneStart(spot.phoneApp ?? null);
    setPhase(spot.phase);
  }, []);
  /** Open `to`, remembering `from` as its way back. */
  const pushFrom = useCallback((from: NavSpot, to: StarPhase) => {
    navStack.current = navOpenFrom(navStack.current, from, to);
  }, []);
  /** Back from the screen on show: true when it went somewhere remembered. */
  const goBackRemembered = useCallback((): boolean => {
    const { spot, rest } = navBackFrom(navStack.current, phaseNow.current);
    navStack.current = rest;
    if (!spot) return false;
    restoreSpot(spot);
    return true;
  }, [restoreSpot]);
  /** Every Settings button: remember this screen, so Settings' Back returns to it (K22). */
  const openSettings = useCallback((shop?: { cat: string; id: string; level: number }) => {
    const at: StarPhase = shop ? shopPhaseFor(shop.cat) : phase;
    pushFrom({ phase: at, nav: activeNav, homePage, trainingTab, ...(shop ? { shop } : {}) }, "settings");
    setPhase("settings");
  }, [phase, activeNav, homePage, trainingTab, pushFrom]);
  /** Open `to` from the screen on show, whichever it is, and remember it (W2: the energy can, "See all achievements", the first steps' Go). */
  const openFromHere = useCallback((to: StarPhase) => {
    pushFrom({ phase, nav: activeNav, homePage, trainingTab }, to);
    setPhase(to);
  }, [phase, activeNav, homePage, trainingTab, pushFrom]);
  /** The drive to training started at the garden's gate, so its way out is the garden (W2). */
  const [driveFromGarden, setDriveFromGarden] = useState(false);
  /** The 3D shop's "See it in the shop": which shop to open, on which item.
   *  Forgotten as soon as you leave that shop. */
  const [shopFocus, setShopFocus] = useState<{ phase: StarPhase; id: string; level: number } | null>(null);
  // The 3D garden and 3D shop are joined by doors (Mikey, 3 Oct 2026): which
  // door you came through decides where you appear.
  const [gardenArrive, setGardenArrive] = useState<"shop" | "gate" | "casino" | "training" | "house" | "street">("gate");
  // the drive to training (only while its setting is on): where "drive-3d" opens, and whether the gym came from it
  const [driveStart, setDriveStart] = useState<"in" | "compound" | "back">("in");
  // a transition clip on the way (Settings → "Transition clips", off by default: lib/star/transitions/flag.ts)
  const [walkClip, setWalkClip] = useState<"garden-car" | "front-door" | null>(null);
  const [gymFromDrive, setGymFromDrive] = useState(false);
  /** The 3D drills opened from the compound: Back goes out to the compound, not the garden. */
  const [drillsFromDrive, setDrillsFromDrive] = useState(false);
  /** Your 3D house was opened from the garden's door (its Back and front door lead back there). */
  const [homeFromGarden, setHomeFromGarden] = useState(false);
  // the phone was taken out in the garden: putting it away puts you back there (U10), until you go somewhere else
  const [phoneFromGarden, setPhoneFromGarden] = useState(false);
  useEffect(() => { if (["dashboard", "skills", "garden", "home-3d", "pre-match"].includes(phase)) setPhoneFromGarden(false); }, [phase]);
  // the gym opened from your house (its home gym of that level, gym/homeGym.ts); null = the club gym from Training
  const [gymHome, setGymHome] = useState<import("@/lib/star/home3d/homes").HomeTier | null>(null);
  // forgotten the moment you go anywhere else (the phone's HOME, the bar, a match; 3D places audit P4)
  useEffect(() => { if (!keepsHouseFromGarden(phase)) setHomeFromGarden(false); }, [phase]);
  // Settings → Look → "Casino: 3D | Classic" (8 Oct 2026)
  const casinoLook = useCasino3dLook();
  const [shopAtDoor, setShopAtDoor] = useState(false);
  // The shopping street (28 Nov 2026): out of the garden's gate. Which door you came out of decides where you
  // appear; the 3D shop's front doors lead back to the street when you came in from it; a showroom or boutique
  // door opens that aisle of the shop (its Back returns to the street).
  const [streetArrive, setStreetArrive] = useState<StreetArrive>("gate");
  const [shopFromStreet, setShopFromStreet] = useState(false);
  const [menuStart, setMenuStart] = useState<StyleGroup | null>(null);
  useEffect(() => { if (phase !== "shop-lifestyle" && phase !== "street-3d") setMenuStart(null); }, [phase]);
  useEffect(() => { if (shopFocus && phase !== shopFocus.phase) setShopFocus(null); }, [phase, shopFocus]);
  const [trainingSkill, setTrainingSkill] = useState<keyof Skills | null>(null);
  /** Which of the 30 levels is being played; null while picking one. */
  const [trainingLevel, setTrainingLevel] = useState<number | null>(null);
  const [lastMatchStats, setLastMatchStats] = useState<MatchStats | null>(null);
  /** Your star rating before and after the last match — the bar on a simmed result (item 36). */
  // The achievements the last match unlocked — the post-match shows them one at a time.
  const [lastMatchAch, setLastMatchAch] = useState<string[]>([]);
  const [lastStarChange, setLastStarChange] = useState<{ from: number; to: number } | null>(null);
  // The boss/team/fans bars before and after the last match, for the post-match bars.
  const [lastRelChange, setLastRelChange] = useState<{ before: { boss: number; team: number; fans: number }; after: { boss: number; team: number; fans: number } } | null>(null);
  // True when the match just played was the boots' last (Harry, 5 Oct 2026:
  // "fix the boots warning" — they wore out with no warning seen).
  const [bootsJustWoreOut, setBootsJustWoreOut] = useState(false);
  const [lastMatchStar, setLastMatchStar] = useState<{ sp: number; base: number; mult: number; toNext: number; gate?: string; total?: number; extra?: { label: string; sp: number; n?: number }[]; held?: number; carried?: number; fromNext?: number } | null>(null);
  /** A whole new star: the full-screen moment. */
  const [newStar, setNewStar] = useState<number | null>(null);
  const prevCareerRef = useRef<CareerState | null>(null);
  const lastMatchAchRef = useRef<string[]>([]);
  lastMatchAchRef.current = lastMatchAch;
  // Whatever the career just earned pops up by itself — an achievement from
  // anywhere, a record broken in a match. A match's own achievements already
  // show on the post-match screen, so they are not shown twice.
  useEffect(() => {
    const prev = prevCareerRef.current;
    prevCareerRef.current = career;
    if (!prev || !career || prev === career) return;
    const earned = earnedBetween(prev, career);
    // Records no longer pop up: they are kept for the season round-up
    // (Mikey, 6 Oct 2026). Only achievements pop up here.
    const records = earned.filter(e => e.kind === "record");
    if (records.length) setCareer(c => (c ? { ...c, seasonRecords: addSeasonRecords(c.seasonRecords, records) } : c));
    // Skip any the big card already showed (shownAchRef): one pop-up per achievement.
    const fresh = earned.filter(e => e.kind === "achievement" && !lastMatchAchRef.current.includes(e.id.slice(4)) && !shownAchRef.current.has(e.id.slice(4)));
    // Your legend lives on (lib/star/hallRecords.ts): a record from one of
    // your own retired careers, broken — checked when something that can
    // break one has just happened (a match, a trophy, an award), so a record
    // never pops up out of nowhere. Each one once a career.
    const moved = career.careerStats.appearances !== prev.careerStats.appearances
      || career.trophies.length !== prev.trophies.length
      || career.ballonDorWins !== prev.ballonDorWins;
    const broken = moved && !career.retired && career.player.firstName === prev.player.firstName
      ? freshHallRecords(career, hallRecordsRef.current) : [];
    if (broken.length) {
      fresh.push(...broken.map(b => ({
        id: `hall:${b.record.def.id}`,
        kind: "record" as const,
        label: "Hall of Fame record broken",
        unlocked: `${b.record.def.label}: ${hallAmount(b.record.def, b.you)} — beating ${b.record.holder.name} (${b.record.holder.value})`,
      })));
      setCareer(c => {
        if (!c) return c;
        let next: CareerState = { ...c, hallRecordsBroken: Array.from(new Set([...(c.hallRecordsBroken ?? []), ...broken.map(b => b.record.def.id)])) };
        for (const b of broken) {
          try {
            next = { ...next, media: generateForCareer(next, {
              kind: "hall-record", record: b.record.def.label, holder: b.record.holder.name,
              was: b.record.holder.value, now: b.you, unit: b.record.def.unit,
            }, `hall-${b.record.def.id}`) };
          } catch { /* the posts are extra: the record still counts */ }
        }
        return next;
      });
    }
    if (fresh.length) setEarnPops(q => [...q, ...fresh.filter(f => !q.some(x => x.id === f.id))]);
  }, [career]);
  // Unlock chain: the achievement pop-up waiting to show (UnlockChain.tsx).
  // `stay`: no "See all achievements" — the player stays on this screen (v0.25.1).
  const [chainPop, setChainPop] = useState<{ label: string; unlocked: string; phone?: boolean; stay?: boolean } | null>(null);
  // A "?" replay of the pointers for the screen you are on (never forced).
  const [helpTour, setHelpTour] = useState<TourStep[] | null>(null);
  // The Star Pass is open from the top bar: the story waits until it shuts.
  const [starPassOpen, setStarPassOpen] = useState(false);
  // The first match's pointer waits a moment, until the match screen is drawn.
  const [matchTourReady, setMatchTourReady] = useState(false);
  useEffect(() => {
    if (phase !== "match") { setMatchTourReady(false); return; }
    const t = window.setTimeout(() => setMatchTourReady(true), 1500);
    return () => window.clearTimeout(t);
  }, [phase]);
  // ── v0.24 first steps (lib/star/unlocks.ts, lib/star/tours.ts) ──
  // The match's achievements, popped up over the post-match screen with no
  // Next button (P2-84).
  const [matchToasts, setMatchToasts] = useState<{ label: string; description: string }[]>([]);
  // "+N energy back" on Home after a match (P2-82).
  const [energyBack, setEnergyBack] = useState<number | null>(null);
  // A drill's tutorial is open (the first time, or from its "?"), and the
  // drill it was dismissed on (so it does not open again on that drill).
  const [drillHelp, setDrillHelp] = useState(false);
  const [drillAutoDone, setDrillAutoDone] = useState<string | null>(null);
  // A locked button's line, as a toast (Sponsors before it opens).
  const [lockNote, setLockNote] = useState<string | null>(null);
  const showLock = useCallback((msg: string) => {
    setLockNote(msg);
    setTimeout(() => setLockNote((n) => (n === msg ? null : n)), /gems/.test(msg) ? 5000 : 2600);
  }, []);
  // "See all achievements" on any achievement pop-up (v0.24, P2-67).
  const seeAllAchievements = useCallback(() => {
    setChainPop(null);
    setEarnPops([]);
    openFromHere("achievements");
  }, [openFromHere]);
  // v0.25 (point 37): energy is explained on the first Home visit (the welcome
  // tour), not at the first full time. The full time shows the numbers only.
  // Breaking-news pop-ups waiting for the dashboard (lib/star/breakingNews.ts).
  const [newsQueue, setNewsQueue] = useState<News[]>([]);
  /** Today's goal, opened from Home (components/star/DailyGoal.tsx). */
  const [dailyOpen, setDailyOpen] = useState(false);
  // One pop-up at a time on Home (lib/star/homeQueue.ts, J6 + K24): the one that is up now.
  const popTurnRef = useRef<PopTurn | null>(null);
  useEffect(() => () => { popTurnRef.current = null; }, [phase]);
  // A signing ends in Breaking News over Home: fetched while you sign, so it is there at once.
  useEffect(() => { if (phase === "trial-reward" || phase === "loan-brief") BreakingNews.preload().catch(() => {}); }, [phase]);
  /** The dugout news is only a banner here (no 3D): nothing waits for it. */
  const [dugoutPlain, setDugoutPlain] = useState(false);
  /** A match was left half way (MatchNotFinished.tsx tells us; null = not looked yet). */
  const [matchLeft, setMatchLeft] = useState<boolean | null>(null);
  const pushNews = useCallback((...n: News[]) => { if (n.length) setNewsQueue(q => [...q, ...n]); }, []);
  const [currentDilemma, setCurrentDilemma] = useState<Dilemma | null>(null);
  const [contractOfferReason, setContractOfferReason] = useState<"form" | "star" | "league" | null>(null);
  /** Set right before jumping to "investments" from the Ownership hub, so a
   *  club card can open straight into that club's boardroom instead of
   *  making the player re-navigate through tabs they just came from. Reset
   *  once read so re-opening Invest from its own home button still starts
   *  on Market like it always has. */
  const [investmentsEntry, setInvestmentsEntry] = useState<{ tab: "market" | "portfolio" | "boardroom"; club?: string; section?: "squad" | "sign" | "manager" | "powers" } | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  // Achievements earned away from a match (a purchase, training, a choice):
  // their pop-ups, with the star rating bar filling (Mikey, 13 Oct 2026).
  // Achievements the big card (offMatchAch) has shown: the small banner skips them.
  const shownAchRef = useRef<Set<string>>(new Set());
  const [offMatchAch, setOffMatchAch] = useState<{ items: { label: string; description: string }[]; star?: { from: StarStep; to: StarStep } } | null>(null);
  // Achievements and records earned, waiting to pop up on Home (P36; lib/star/earnPops.ts).
  const [earnPops, setEarnPops] = useState<EarnPop[]>([]);
  /** A star rating that just moved — see toastRatingChange. Cleared the same
   *  flat-timeout way the achievement toast above already is. */
  const [ratingChange, setRatingChange] = useState<{ from: number; to: number } | null>(null);
  const [relationshipGameKind, setRelationshipGameKind] = useState<RelationshipKind | null>(null);
  const [advertDealId, setAdvertDealId] = useState<string | null>(null);
  /** The one vote in flight, of any of the kinds this engine now proposes —
   *  Phase 2's proof-of-concept (selling a player) plus Phase 3's kit and
   *  presidency votes, all sharing the exact same VoteCeremony/resolve
   *  pattern. See handleVoteDone below. */
  const [pendingVote, setPendingVote] = useState<
    | { kind: "sellPlayer"; proposal: SellPlayerVoteProposal }
    | { kind: "kit"; proposal: KitVoteProposal }
    | { kind: "president"; proposal: PresidentVoteProposal }
    | { kind: "ruleChange"; proposal: RuleChangeProposal }
    | { kind: "bodyPresidency"; proposal: PresidencyVoteProposal }
    | null
  >(null);
  const [transferOffers, setTransferOffers] = useState<TransferOffer[]>([]);
  // A club from the transfer window's list, while you talk terms with it.
  const [talkOffer, setTalkOffer] = useState<TransferOffer | null>(null);
  /** The week the loan brief was last read. A loan target shown before
   *  every single fixture would be a toll gate; shown once a week it is a
   *  reminder. See the LoanBrief block further down. */
  const [loanBriefWeek, setLoanBriefWeek] = useState<number | null>(null);
  /** The trial's closing "A scout has spotted you" card is on screen. The last
   *  stage's result is on the career by then (so a closed app loses nothing),
   *  and without this the "finished trial goes straight on" guard below would
   *  skip the card the instant that result was written. */
  const trialEndingRef = useRef(false);
  const [pressQuestion, setPressQuestion] = useState<PressQuestion | null>(null);
  /** Whether they won it is only known at the ceremony, so it is carried here. */
  const [wonBallonDor, setWonBallonDor] = useState(false);
  const clampRel = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  // Nothing is written back until the load has run, so the initial
  // "profile-setup" render cannot wipe a pending phase before we have read it.
  const [hydrated, setHydrated] = useState(false);
  /** Leo's 24 Oct update → bug fixes (lib/star/leoUpdate.ts): off = the old behaviour. */
  const bugFixesOn = useLeoUpdate("bugFixes");
  // Stays true while we check for a cloud save, so we show a spinner rather
  // than the new-career setup screen during the async fetch.
  const [cloudLoading, setCloudLoading] = useState(true);
  /** This device's copy and the cloud's went different ways — the player
   *  picks one (ClashAtLoad; the rule is lib/star/saveClash.ts). */
  const [saveClash, setSaveClash] = useState<SaveClash | null>(null);
  /**
   * A career only ever exists tied to an account now — see the "sign in to
   * play" gate below. Reported directly, after the cross-account save
   * contamination bug: a save that can live in an ambiguous, maybe-signed-in
   * local state is a save that can end up attached to the wrong account.
   * Requiring an account before a career can even be created removes that
   * state entirely — there is no longer a signed-out career for local
   * storage and a real account's cloud row to ever disagree about.
   */
  const [signedIn, setSignedIn] = useState(false);
  const cloudSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The cloud save the timer (3 s or up to 60 s) is still holding, if any — see the
   *  flush-on-hide effect below the save effect. */
  const pendingCloudSave = useRef<{ career: CareerState; slot: number } | null>(null);
  /** Season and matches played at the last cloud save: when either moves on,
   *  the next save goes up in 3 s rather than within the minute (cloudMarkOf). */
  const lastCloudMark = useRef("");
  /**
   * WHICH ACCOUNT — always the signed-in user's id (see the sign-in gate:
   * nothing past it runs without one). Resolved once, here, before anything
   * else reads or writes a save — see storage.ts's own note on why a save
   * must never be read or written without knowing whose it is. Signing in
   * or out always does a full page navigation in this app (OAuth redirect /
   * a server sign-out route), so this never goes stale mid-session.
   *
   * WHICH SAVE, within that account, is the separate `activeSlot` just
   * below — every actual localStorage/cloud key is built from both
   * together via storage.ts's slotScope(scopeRef.current, activeSlot).
   */
  const scopeRef = useRef<string>(ANON_SCOPE);
  /**
   * The save currently on screen, 1..MAX_SAVE_SLOTS — see CareersPage
   * (Settings) for switching it and lib/star/storage.ts's slotScope for how
   * it turns into an actual key. Kept as both state (so the Settings screen
   * re-renders when it changes) and a ref (so callbacks and effects always
   * read the current value without needing it in their dependency arrays,
   * the same pattern scopeRef already uses) — setActiveSlot below keeps the
   * two in lockstep so nothing has to choose between them.
   */
  const [activeSlot, setActiveSlotState] = useState(1);
  useEffect(() => { notePlaying(career, activeSlot); }, [career, activeSlot]);
  const activeSlotRef = useRef(1);
  const setActiveSlot = useCallback((slot: number) => {
    activeSlotRef.current = slot;
    setActiveSlotState(slot);
    saveActiveSlot(scopeRef.current, slot);
  }, []);
  // The test career's switches (drive, garden levels, transitions…) read ON only while it is on screen.
  setTestCareerOn(activeSlot === TEST_SLOT && isTestCareer(career));
  // A pure "please re-render" counter for the one save-list mutation that
  // doesn't already change career/phase/activeSlot on its own — deleting a
  // save that ISN'T the one on screen. See handleDeleteSave.
  const [, bumpSaves] = useState(0);
  /**
   * THE TITLE SCREEN (TitleScreen.tsx) — shown in front of whatever the
   * load decided, every time the game opens, and again from Settings'
   * "Main menu". Held as its own flag rather than a StarPhase on purpose:
   * the phase is what a refresh resumes (saveStarPhase), and writing
   * "title" into it would wipe a pending Ballon d'Or or contract. Continue
   * just lowers the flag, so the game carries on exactly as today's load
   * left it.
   */
  const [titleOpen, setTitleOpen] = useState(true);
  /** The phone app's first screen (lib/app/welcome.ts): only in an app built with sign-in, on a phone with no career. */
  const [appWelcome, setAppWelcome] = useState(APP_SIGN_IN);
  // What the account paid for, put into the career on Home (lib/star/gemShop.ts). Never behind the opening or the main menu.
  // The Load Game list shows this device's copies. Opening it brings every
  // other slot up to the cloud's version (storage.ts syncSlotsFromCloud), then
  // this makes the list draw again (Mikey, 27 Nov 2026).
  const [, setSlotsTick] = useState(0);
  useEffect(() => {
    if (!titleOpen || !signedIn || (PACKED_APP && !appBackupOn())) return;
    let dead = false;
    void syncSlotsFromCloud(scopeRef.current, activeSlotRef.current).then((r) => {
      if (!dead && (r.updated.length > 0 || r.clash.length > 0)) setSlotsTick((n) => n + 1);
    }).catch(() => { /* a list refresh never breaks the title */ });
    return () => { dead = true; };
  }, [titleOpen, signedIn]);
  /** Settings opened FROM the title: its back button returns there, to the
   *  phase the game was on underneath. */
  const [settingsFromTitle, setSettingsFromTitle] = useState<StarPhase | null>(null);
  /** The title screen's own Settings page (v0.25 points 1-2): this device's
   *  settings only, no save, no top bar — Back returns to the title. */
  const [globalSettings, setGlobalSettings] = useState(false);
  /** The farewell's standing ovation, playing over the match (the minute you came off). */
  const [ovationAt, setOvationAt] = useState<number | null>(null);
  /** The Hall of Fame (HallOfFame.tsx): over whatever is underneath, the
   *  title or the end of a career. Back closes it. */
  const [hallOpen, setHallOpen] = useState(false);
  /** My careers (card D1, components/star/careers/): Load, New career with every place taken, and Settings open it. */
  const [careersOpen, setCareersOpen] = useState<null | "play" | "replace">(null);
  const [storyOpen, setStoryOpen] = useState(false);
  /** How many careers are in it, for the title's button. */
  const [hallCount, setHallCount] = useState(0);
  /** The Hall's careers on this device: their bests are records every later
   *  career chases (lib/star/hallRecords.ts, Leo 6 Oct 2026). */
  const [hallEntries, setHallEntries] = useState<HallEntry[]>([]);
  /**
   * THE FAREWELL MATCH (Leo, 6 Oct 2026): the two sides and the stand-in
   * career the real match is played on (lib/star/farewell.ts), made once when
   * the invite opens and kept until the career retires; then the result.
   */
  const [farewell, setFarewell] = useState<{ sides: FarewellSides; career: CareerState; fixture: Fixture } | null>(null);
  const [farewellStats, setFarewellStats] = useState<MatchStats | null>(null);
  /** The end screen's Share link (a code for this career, Leo 6 Oct 2026):
   *  the same entry the Hall keeps (same id), made once when it opens. */
  const [linkEntry, setLinkEntry] = useState<HallEntry | null>(null);
  const hallRecords = useMemo(() => hallRecordBook(hallEntries, { calendarYears: bugFixesOn }), [hallEntries, bugFixesOn]);
  const hallRecordsRef = useRef(hallRecords);
  hallRecordsRef.current = hallRecords;
  useEffect(() => { if (titleScreenSkipped()) setTitleOpen(false); }, []);
  useEffect(() => {
    if (!titleOpen || hallOpen) return;
    // A career that retired before the Hall existed is still in its slot.
    try { collectRetiredIntoHall(scopeRef.current); } catch { /* the count still shows */ }
    setHallCount(loadHall(scopeRef.current).entries.length);
    // signedIn and activeSlot: the account is only known once sign-in has
    // finished, which can be after the title first shows.
  }, [titleOpen, hallOpen, signedIn, activeSlot]);
  // The Hall's records: read again whenever a different career is on screen
  // (a new career, another save slot) or the Hall itself changed.
  const careerKey = career ? `${career.player.firstName}|${career.player.lastName}|${career.player.startYear}|${career.retired ? 1 : 0}` : "";
  useEffect(() => {
    try { setHallEntries(loadHall(scopeRef.current).entries); } catch { setHallEntries([]); }
  }, [careerKey, hallCount, hallOpen, signedIn, activeSlot]);
  // The openings this career, and the ones in the Hall of Fame, have unlocked (card B2, lib/star/loading/openings.ts).
  const openings = useOpenings();
  const trophiesWon = career?.trophies?.length ?? 0, goldenBallsWon = career ? goldenBalls(career) : 0;
  useEffect(() => {
    noteOpenings({ trophies: trophiesWon, goldenBalls: goldenBallsWon }, ...hallEntries.map((e) => ({ trophies: e.card.trophies, goldenBalls: e.card.ballonDors })));
  }, [trophiesWon, goldenBallsWon, hallEntries]);
  const homeShirt = career?.player.club ? clubTheme(career.player.club, career).shirt : null;
  useEffect(() => noteOpeningKit(homeShirt), [homeShirt]);
  // Left Settings some other way (switched save, a face editor's own exit):
  // its back button goes home again, not to the title.
  useEffect(() => {
    if (settingsFromTitle && phase !== "settings" && phase !== "face-editor" && phase !== "fake-face-editor") setSettingsFromTitle(null);
  }, [phase, settingsFromTitle]);

  /** The careers kept on this device with no account: a guest's, the phone app's, a developer's copy's. */
  const openDeviceCareers = async () => {
    scopeRef.current = ANON_SCOPE;
    const anonSlot = await openingSlot(ANON_SCOPE);
    activeSlotRef.current = anonSlot;
    setActiveSlotState(anonSlot);
    await loadCareerIntoState(anonSlot);
  };
  /** Play now, or "Play without signing in": straight to making a player when there is no career here yet. */
  const playWithoutAccount = () => {
    startDeviceGuest();
    if (!guestCareersHere()) setTitleOpen(false);
    loadFromMenu.current = true; // the title picture stays up until it is ready: no loading screen in between
    void openDeviceCareers().finally(() => setSignedIn(true));
  };
  /** What came into the account when a guest signed in (components/guest/AfterSignIn.tsx), and the menu's two ways back to signing in. */
  const [broughtIn, setBroughtIn] = useState<BroughtIn | null>(null);
  const [pickSave, setPickSave] = useState(false);
  const [signInFromMenu, setSignInFromMenu] = useState(false);

  useEffect(() => {
    const init = async () => {
      // With Leo's bug fixes on, NOT hydrated here: loadCareerIntoState sets
      // it once the phase is decided. Set here (the old way, switch off), the
      // "profile-setup" first render wrote over (in practice REMOVED) the
      // saved resumable phase before it was read.
      if (!leoUpdateOn("bugFixes")) setHydrated(true);
      // The packed phone app has no accounts: it never asks the server who
      // you are (lib/app/packed.ts), so it starts with no signal.
      const user = PACKED_APP ? null : (await createClient().auth.getUser()).data.user;
      if (!user) {
        // No account. In production that is the end of it — see the note on
        // `signedIn` above for why requiring an account is deliberate.
        //
        // In DEVELOPMENT ONLY, fall back to the local-only ANON_SCOPE career
        // that storage.ts still supports, so the game can actually be played
        // (and therefore SEEN) without completing Google OAuth — impossible in
        // a sandbox, a headless browser or CI. See lib/star/devMode.ts for the
        // full reasoning and for why this cannot reach production.
        //
        // A career started this way lives in this browser's localStorage and
        // never syncs to the cloud: the cloud step inside loadCareerIntoState
        // is a no-op without a user id, which is correct — there is no account
        // to sync it to.
        //
        // The packed phone app plays exactly this way, for real: the career
        // lives on the phone (lib/app/packed.ts). Not through
        // offlineDevPlayEnabled, which also opens the admin and Dev tools.
        //
        // And on the website a guest who tapped Play now (lib/guest/deviceGuest.ts): the same, in this browser.
        if (PACKED_APP || offlineDevPlayEnabled() || deviceGuestHere()) {
          setSignedIn(true);
          await openDeviceCareers();
          return;
        }
        setSignedIn(false);
        setCloudLoading(false);
        return;
      }
      // Guests (lib/guest): a guest ACCOUNT saves like any account. A real one that has just signed in gets every career
      // played here before that, in its empty slots, with the one being played open (lib/guest/bringIn.ts). Before
      // anything reads this account's saves.
      if (!isGuestUser(user)) {
        if (guestAccountsOn()) noteUpgradeFinished(user);
        const came = await bringGuestCareersIn(user.id);
        if (came.moved.length || came.waiting) setBroughtIn(came);
      }
      setSignedIn(true);
      scopeRef.current = user.id;
      const slot = await openingSlot(scopeRef.current);
      activeSlotRef.current = slot;
      setActiveSlotState(slot);
      await loadCareerIntoState(slot);
    };
    init();
    // loadCareerIntoState is declared further down as a useCallback with its
    // own stable, empty dependency list (see its own doc) — this effect only
    // ever needs to run once, at mount, exactly as it always has.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!career) return;
    // Bank the star rating into the live career first (starPoints.ts): its
    // high-water marks have to travel with the state, or something bought
    // and then lost between two saves would take its points with it. This
    // re-runs the effect once with the banked career, which then saves.
    const banked = withStars(career);
    if (JSON.stringify([banked.stars, banked.starBest, banked.starLedger, banked.awards]) !== JSON.stringify([career.stars, career.starBest, career.starLedger, career.awards])) {
      setCareer(banked);
      return;
    }
    saveCareer(career, slotScope(scopeRef.current, activeSlotRef.current)); // localStorage — immediate
    // Cloud save (Mikey, 6 Nov 2026: server time). The phone copy above is
    // written on every change; the cloud copy goes up:
    //   - 3 s after a match is played or a season turns (as before: a burst
    //     of updates at full time makes one write), and
    //   - otherwise at most once a minute, carrying the latest career.
    // It used to go 3 s after EVERY change (each tap in a menu, each shop
    // buy), about a third of the site's server time. Hiding or closing the
    // page still sends what is waiting at once (flushOnHide, below).
    // The slot is captured at the change, not when the timer fires — see
    // flushCloudSave's own note on why a save in flight has to land on the
    // slot it was really FOR.
    const slotAtSaveTime = activeSlotRef.current;
    latestCareerRef.current = { career, slot: slotAtSaveTime };
    pendingCloudSave.current = { career, slot: slotAtSaveTime };
    const mark = cloudMarkOf(career);
    const send = () => {
      cloudSaveTimer.current = null;
      const p = pendingCloudSave.current;
      if (!p) return;
      pendingCloudSave.current = null;
      lastCloudMark.current = cloudMarkOf(p.career);
      saveCareerToCloud(p.career, p.slot, { scope: slotScope(scopeRef.current, p.slot) });
    };
    if (mark !== lastCloudMark.current) {
      if (cloudSaveTimer.current) clearTimeout(cloudSaveTimer.current);
      cloudSaveTimer.current = setTimeout(send, 3000);
    } else if (!cloudSaveTimer.current) {
      cloudSaveTimer.current = setTimeout(send, 60_000);
    }
  }, [career]);

  // ── Signal comes back: upload what this device has that the cloud hasn't ──
  //
  // Played underground or offline, the uploads failed; before this, nothing
  // was sent again until the next change. Now it goes the moment the phone
  // is back online, or the app is reopened with signal — only when this
  // device really holds unconfirmed progress (hasUnsyncedProgress).
  const latestCareerRef = useRef<{ career: CareerState; slot: number } | null>(null);
  useEffect(() => {
    const uploadIfBehind = () => {
      const latest = latestCareerRef.current;
      if (!latest || pendingCloudSave.current) return; // a save is already on its way
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      const scope = slotScope(scopeRef.current, latest.slot);
      if (!hasUnsyncedProgress(scope, latest.career)) return;
      saveCareerToCloud(latest.career, latest.slot, { scope });
    };
    const onVisible = () => { if (document.visibilityState === "visible") uploadIfBehind(); };
    window.addEventListener("online", uploadIfBehind);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", uploadIfBehind);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // The server put an edited save back (lib/star/saveGuard.ts, enforce
  // mode): play on from its copy.
  useEffect(() => onSaveCorrected((slot, fixed) => {
    if (slot === activeSlotRef.current) setCareer(fixed);
  }), []);

  // ── Leaving the page must not lose the last few seconds ──
  //
  // The cloud save above waits 3 s, or up to a minute (6 Nov 2026). Switching
  // app, locking the phone or closing the tab inside that wait used to leave
  // the cloud one step behind: the timer never fired, and the next device (or a
  // wiped browser) loaded the older save. When the page is hidden, the
  // pending save goes NOW instead — and the local copy is written again too,
  // belt and braces, since it is the one thing guaranteed to be there on
  // return. Nothing is sent when nothing is pending.
  useEffect(() => {
    const flushOnHide = () => {
      const pending = pendingCloudSave.current;
      if (!pending) return;
      pendingCloudSave.current = null;
      if (cloudSaveTimer.current) { clearTimeout(cloudSaveTimer.current); cloudSaveTimer.current = null; }
      saveCareer(pending.career, slotScope(scopeRef.current, pending.slot));
      saveCareerToCloud(pending.career, pending.slot, { leavingPage: true, scope: slotScope(scopeRef.current, pending.slot) });
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flushOnHide(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushOnHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushOnHide);
    };
  }, []);

  /**
   * EVERY NEW SCREEN STARTS AT THE TOP OF ITSELF.
   *
   * Found by playtest, reproduced seven times across unrelated screens, and it
   * is worst in exactly the place it can least afford to be.
   *
   * On a phone, almost every "next" button in this game is below the fold —
   * "Start Career", "Continue →", "Team sheets →", "KICK OFF". So the player
   * scrolls down to press it. Changing phase swaps what is rendered but does
   * not touch the scroll position, so the NEXT screen opens already scrolled
   * down by however far the last one needed.
   *
   * Measured: after scrolling to find KICK OFF, the live match opened at
   * `scrollY: 333` with the canvas at `y: -128` — the pitch, the ball and both
   * teams genuinely above the top of the screen, leaving a black area and a
   * stats strip. The player's own match, invisible, until they think to scroll
   * up. The same thing put the opening trial's ball off-screen, and both face
   * editors.
   *
   * It is also the reason an automated driver reported "22 of 22 attempts made
   * no contact with the ball" — it was dragging at a pitch that was not on the
   * screen.
   *
   * Deliberately keyed on `phase` alone: this is about arriving somewhere new,
   * not about re-rendering. Scrolling within a screen is untouched.
   */
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo(0, 0);
    // The phone frame and several screens scroll in their own element rather
    // than the window, so the window alone is not always the thing that moved.
    document.querySelectorAll<HTMLElement>("[data-scroll-root]").forEach(el => { el.scrollTop = 0; });
  }, [phase]);

  // Only the phases a refresh must return you to are written; everything else
  // clears the record — see RESUMABLE in storage.ts.
  useEffect(() => {
    if (hydrated) {
      // A refresh during the farewell goes back to the final whistle: the
      // farewell is played again from the start (nothing of it is saved until
      // the career retires).
      // Talks in the SUMMER window go back to the window's list: the season
      // is over, so the dashboard would have no way on.
      // Settings remembers the screen under it (K20, K21): a refresh in there
      // must not lose the talks, the awards or a renewal.
      const at = underSettings(navStack.current, phase, settingsFromTitle);
      const summerDeal = at === "transfer-request-talk";
      const resumable = at.startsWith("farewell-") ? "retirement" : summerDeal ? "season-transfer" : at;
      saveStarPhase(resumable, slotScope(scopeRef.current, activeSlotRef.current), contractOfferReason === "league" ? "form" : contractOfferReason ?? undefined, wonBallonDor);
    }
  }, [hydrated, phase, contractOfferReason, wonBallonDor, settingsFromTitle]);

  // The fixture the post-match screen is reporting on. Held in state because
  // crediting the result marks it played, so re-deriving "first unplayed" would
  // name the NEXT opponent — and would be null after the final fixture, which
  // used to strand the career with no way to reach the Ballon d'Or / next season.
  const [playedFixture, setPlayedFixture] = useState<Fixture | null>(null);
  /** The nation's match you just watched on TV (Plan B). */
  const [watchedFixture, setWatchedFixture] = useState<Fixture | null>(null);
  // The club match you just watched from the stands (card K19).
  const [watched, setWatched] = useState<WatchedMatch | null>(null);
  // The freshly-drawn round waiting to be shown on the Draw screen. Set by
  // continueAfterMatch when the match just played drew a new round in a
  // domestic cup, or a new tie in the Champions/Europa League; cleared once
  // the player has clicked through it.
  const [pendingDraw, setPendingDraw] = useState<{ competition: string; round: DrawRound } | null>(null);
  // The play-off round-up last shown ("season:round:week" or "season:end"),
  // so coming back from it moves on instead of showing it again.
  const roundupShown = useRef<string | null>(null);
  // The cup/European round-up waiting to be shown, and the ones already seen.
  const [pendingKo, setPendingKo] = useState<{ competition: string; stages: RoundupStage[]; nextLine: string } | null>(null);
  const koShown = useRef<Set<string>>(new Set());

  // Ordered by week, not by array position — a knockout round earned mid-season
  // is appended to the fixture list and would otherwise sort to the very end.
  const nextFixture = career ? nextFixtureFor(career) : null;
  // A refresh mid-match says so on the next load (lib/star/matchMark.ts).
  useMatchMark(phase, career, nextFixture, () => slotScope(scopeRef.current, activeSlotRef.current));
  // The matchday programme the match's loading screen shows (lib/star/loading/programme.ts).
  const programmeKey = career && nextFixture ? `${career.season}|${nextFixture.week}|${nextFixture.opponent}|${nextFixture.competition ?? ""}|${career.fixtures?.length ?? 0}` : "";
  useEffect(() => {
    if (!career || !nextFixture) return;
    try { setLoadContext("match", { programme: programmeFor(career, nextFixture) }); } catch { /* the programme falls back to its plain cover */ }
  }, [programmeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // International breaks (lib/star/international.ts): the window that has
  // come round and not been decided yet, and — for an international — the
  // stand-in career the match is handed (your side is the nation).
  // The international world (lib/star/intl/career.ts): the window or
  // tournament whose squad is named now.
  const intlDue = useMemo(() => (career ? periodDue(career) : null), [career]);
  // A save from before the international world (or a new season the rollover
  // has not synced yet): bring it into step once.
  useEffect(() => {
    if (career?.player?.club && career.fixtures?.length && !career.intl?.xi?.[career.season]) setCareer(syncIntl(career));
  }, [career]);
  const intlMatchCareer = useMemo(
    () => (career && nextFixture?.kind === "international" ? internationalCareer(career, nextFixture) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [career?.season, career?.week, nextFixture?.week, nextFixture?.opponent, nextFixture?.kind],
  );
  useEffect(() => {
    if (phase === "dashboard" && intlDue !== null) setPhase("intl-callup");
    else if (phase === "intl-callup" && intlDue === null) setPhase("dashboard");
  }, [phase, intlDue]);
  // The summer tournament (lib/star/tournament.ts): once the club season is
  // over in a tournament summer, the manager names his squad.
  // Replaced by the international world; an old save part-way through one
  // still finishes it (its fixtures settle through tournament.ts).
  const tournDue = false as boolean;
  void tournamentDue;
  useEffect(() => {
    if (phase === "dashboard" && tournDue) setPhase("intl-tournament");
    else if (phase === "intl-tournament" && !tournDue) setPhase("dashboard");
    else if (phase === "intl-tournament-table" && career && career.tournament?.season !== career.season) setPhase("dashboard");
    else if (phase === "intl-watched" && !watchedFixture) setPhase("dashboard");
    else if (phase === "watched" && !watched) setPhase("dashboard");
  }, [phase, tournDue, career, watchedFixture, watched]);
  // Every fixture played and the season not yet rolled over. The dashboard has
  // nothing to offer in this state on its own, which is what made a refresh here
  // a dead end.
  const seasonOver = !!career && career.fixtures.length > 0 && !nextFixture;
  // Who the manager has picked this week, and which dead balls would be yours.
  const selection = career ? selectionFor(career) : null;
  // v0.15 item 6: each star counts double towards penalties (setPieces.ts).
  const duties = career && selection ? setPieceDuties(career, selection.status) : null;
  // What your energy — and therefore your selection — will actually be once
  // you go and play: every day still unspent this week counts toward it
  // automatically (handlePlayMatch banks it for real the moment you commit).
  // The pre-match screen reads THESE, not the raw pre-credit `career`/
  // `selection` above, so it shows and decides off the number you're really
  // about to have rather than a stale one from before this week finished.
  // The Phone button's red dot: unread things on the phone, until you read them.
  const [phoneSeenTick, setPhoneSeenTick] = useState(0);
  useEffect(() => {
    const on = () => setPhoneSeenTick((t) => t + 1);
    window.addEventListener(PHONE_SEEN_EVENT, on);
    return () => window.removeEventListener(PHONE_SEEN_EVENT, on);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const phoneUnread = useMemo(() => (career ? phoneUnreadCount(career, hallChaseLine(career, hallRecords)?.text ?? null) : 0), [career, phoneSeenTick, hallRecords]);
  const preMatchEnergy = career ? projectedEnergy(career) : 0;
  const preMatchSelection = career ? selectionFor({ ...career, energy: preMatchEnergy }) : null;
  // Item 24: the sub's planned minute and ladder show only with Settings →
  // Developer tools → "Show developer info" on (a per-device switch).
  const showDevInfo = devInfoOn();
  const myTeam = (f: typeof nextFixture) =>
    f?.kind === "international" ? nationOf(career!) : career!.player.club;
  const nextMatchLabel = nextFixture
    ? `Next: ${nextFixture.home ? myTeam(nextFixture) : nextFixture.opponent} v ${nextFixture.home ? nextFixture.opponent : myTeam(nextFixture)}`
    : "Season complete";
  // When it is played, in real dates. The fixture list has had these since the
  // calendar landed; this is the screen everybody actually looks at.
  const nextMatchDate = nextFixture && career
    ? fixtureDateLabel(career.player.startYear, career.season, nextFixture.week, nextFixture.kind, divisionOf(career))
    : null;

  /**
   * A new career, with the actual squad of the club you picked.
   *
   * The club list already comes from the database — ProfileSetup builds it from
   * the clubs that exist in FC 26 — so the name in the career matches the name
   * in `sofifa_players` and the roster can simply be fetched. Once it is, the
   * goal crediting that already exists starts attributing goals to real
   * players, because it matches on name and always did.
   *
   * The career is created and shown FIRST, then the squad arrives and replaces
   * the generated one. Blocking character creation on a network request to make
   * a screen you are not looking at correct would be the wrong trade; and if the
   * request never lands, the generated squad it was born with is a working
   * squad.
   */
  const handleProfileComplete = useCallback((player: StarPlayer, clubs: string[], division: CareerDivision, startDivision?: CareerDivision) => {
    // ── Into the trial, not the dashboard ──
    //
    // A career opens on a trial: five stages on the live match engine, seeded
    // once so it is the same afternoon however many times the app is closed
    // and re-opened. The career itself is fully built before any of it — the
    // trial is a scene played over a career that already exists, so nothing
    // about it can leave a half-made save behind if the tab closes halfway
    // through. Both squad fetches below still run during it, which is time the
    // trial is spending anyway.
    //
    // ── You arrive with NO CLUB ──
    //
    // This is what the whole `makeIdentity`/`attachClub` split was for. A
    // trialist is a real, complete, saveable career that nobody has signed:
    // real skills, real money, real relationships, and no league, no fixtures
    // and no squad, because he does not have a club to have them at.
    //
    // The club you picked on the setup screen is where the trial IS, not where
    // you play — `attachClub` runs later, once somebody actually offers.
    // `startDivision`: an ad's custom start point (lib/campaigns.ts startLeague);
    // the trial's scout then offers a club from that division. Absent = as before.
    const created = { ...makeIdentity(player, division), trial: { ...startTrial(), ...(startDivision ? { startDivision } : {}) } };
    // A new save starts its matches at normal speed, not the last save's
    // (Mikey's playtest, 24 Oct 2026: "it should start at one time speed").
    try { localStorage.removeItem("star-match-speed"); localStorage.removeItem("star-first-header-coached"); localStorage.removeItem("star-first-coached"); } catch { /* no storage */ }
    setCareer(created);
    setPhase("trial-stages");
    // ── The squad fetches have MOVED to the signing ──
    //
    // They used to fire here, on the reasoning that the trial was time they
    // could spend anyway. That was right when the club was already known; it
    // is wrong now, because at this moment there is no club — which club's
    // dressing room to fetch is the question the trial is about to answer.
    // They fire the instant an offer is accepted instead (see the scout-offers
    // screen), which is still before the first screen that needs them.
    //
    // The shared team sheets are not club-specific and still fire now.
    fetchSharedLineups();
    // The XP Book (/admin/star-xp): the XP amounts every career uses.
    refreshXpConfig();
    void clubs;
    // Whoever the database currently has out of contract — signable by any
    // club, yours included, the moment a transfer window opens. See
    // lib/star/leagueSquads.ts's fetchFreeAgents.
    fetchFreeAgents().then((freeAgents) => {
      setCareer(c => (c ? { ...c, freeAgents } : c));
    });
    // ── …and the wider world, for the rare transfer that crosses out of the
    // division entirely — see lib/star/leagueTransfers.ts's
    // runInternationalWindow. ──
    fetchLeagueSquads(externalClubsFor(clubs)).then((externalSquads) => {
      setCareer(c => (c ? { ...c, externalSquads } : c));
    });
  }, []);

  // An ad's landing page (/play/<campaign>, lib/campaigns.ts) left a note:
  // start its ready-made career now, instead of the set-up screen. Only when
  // there is no career; a player who has one keeps it. Off unless guests are on.
  // `campaignStartRef` keeps the ad's career until its trial is under way: a
  // second, slower save-load at start-up (React runs the load twice in
  // development) can land after the career was made and blank it; the ref
  // starts it again instead of dropping to the set-up screen.
  const campaignStartRef = useRef<ReturnType<typeof takePendingCampaign>>(null);
  useEffect(() => {
    if (!guestAccountsOn()) return;
    if (career && (phase !== "trial-stages" || Object.keys(career.trial?.results ?? {}).length > 0)) campaignStartRef.current = null;
    if (cloudLoading || career || phase !== "profile-setup") return;
    const campaign = campaignStartRef.current ?? takePendingCampaign();
    if (!campaign) return;
    campaignStartRef.current = campaign;
    setTitleOpen(false);
    handleProfileComplete(campaignPlayer(campaign), [], campaignDivision(campaign), campaign.startLeague);
  }, [cloudLoading, career, phase, handleProfileComplete]);
  useEffect(() => { if (guestAccountsOn() && hasPendingCampaign()) setTitleOpen(false); }, []);

  /**
   * The month you won, held until you dismiss it.
   *
   * Only ever set when the winner is you. Somebody else taking it is news and
   * belongs in the feed; yours stops the game once.
   */
  const [potmWin, setPotmWin] = useState<MonthAward | null>(null);
  /** The team sheets, shown between the pre-match screen and kick-off. */
  const [showTeams, setShowTeams] = useState(false);
  /**
   * Asked to play somewhere other than your named position. Lives on the
   * career now, not component state — it used to reset the moment you
   * kicked off, so a choice never survived past the match it was made for,
   * reported directly as "it should stay until I change it again". Applies
   * to every match from here on, not just the next one.
   */
  const playAs = career?.playAs ?? null;
  const setPlayAs = useCallback((role: Role | null) => {
    setCareer(c => (c ? { ...c, playAs: role } : c));
  }, []);

  const handleExit = useCallback(() => {
    // In-app, not confirm(): a browser box throws the player out of full
    // screen (v0.25 live test).
    void askConfirm("Leave the career? It stays saved. You come back to exactly this.", "Leave").then(ok => {
      if (ok) window.location.href = "/";
    });
  }, []);

  const handleNavigate = useCallback((tab: NavTab) => {
    // The bar and the house go straight to their place: nothing to go back to.
    navStack.current = [];
    setActiveNav(tab);
    if (tab === "league") setPhase("league");
    else if (tab === "skills") { setTrainingTab("training"); setPhase("skills"); }
    // PROTOTYPE (home-screen proto): Relationships is its own button now.
    else if (tab === "life") { setTrainingTab("life"); setPhase("skills"); }
    else if (tab === "home") { setHomePage(1); setPhase("dashboard"); }
    else if (tab === "media") setPhase("media");
    else if (tab === "play") setPhase("pre-match");
  }, []);

  const handleBackToDashboard = useCallback(() => {
    // Back goes back: to the Phone, Relations, Stats or the Shop it came from.
    if (goBackRemembered()) return;
    setActiveNav("home");
    setPhase("dashboard");
  }, [goBackRemembered]);

  /**
   * ── Back out of Settings, to wherever this career actually lives ──
   *
   * Settings is the one screen a career with no club can legitimately be on,
   * and its back button was `handleBackToDashboard` because that handler
   * already existed. So a free agent — or a player mid-trial — who opened
   * Settings and tapped Back landed on the CLUB dashboard: the shop, the
   * casino, every club button, and, because the "is the season over" check
   * passes trivially on an empty fixture list, an "End of Season 🏆" button
   * that would run the awards and season-advance flow on a career with no
   * league at all.
   *
   * `hasClub` (calendar.ts) is the question, and it is exactly the question
   * the load path already asks to decide which shell to resume onto.
   */
  const handleBackFromSettings = useCallback(() => {
    // Back to the very screen the gear was pressed on, while this career can still be on it.
    const { spot } = navBackFrom(navStack.current, phaseNow.current);
    const here = !spot || !career || settingsSpotOk(spot, { club: hasClub(career), youth: career.placement?.kind === "youth" });
    if (career && !hasClub(career)) {
      if (spot && here && goBackRemembered()) return;
      setPhase(clublessPhaseFor(career));
      return;
    }
    if (here && goBackRemembered()) return;
    navStack.current = [];
    setActiveNav("home");
    setPhase("dashboard");
  }, [career, goBackRemembered]);

  // The Rule Book and Investments (see the "ownership" phase below) are only
  // ever reached FROM the Ownership hub now (Reputation also opens from
  // Relationships and Home, so it remembers instead: lib/star/navReturn.ts).
  // Rule Book/Invest stopped being their own separate dashboard buttons when
  // Ownership consolidated them into one. Reported directly: their own back
  // button dropped all the way to the dashboard instead of returning to
  // Ownership, "the same thing if you were to click the home button" —
  // wired to `handleBackToDashboard` because it existed already, not because
  // dashboard is genuinely where any of them were opened from.
  const handleBackToOwnership = useCallback(() => {
    setPhase("ownership");
  }, []);

  // Back out of a Life-opened screen (shop, sponsors, contract…) onto the
  // Life tab of the merged Training area, not the Training tab it shares a
  // nav slot with.
  const handleBackToLife = useCallback(() => {
    setActiveNav("skills");
    setTrainingTab("life");
    setPhase("skills");
  }, []);

  const handleTrain = useCallback((skill: keyof Skills) => {
    // The story's training day (story.ts): Power and Technique, free.
    if (!career || (trainingLeft(career) <= 0 && !trainingDayOn(career))) return;
    setTrainingSkill(skill);
    setTrainingLevel(null);
    setPhase("training");
  }, [career]);

  // Put your feet up. Costs a day of the week, buys back some happiness.
  const handleRest = useCallback(() => {
    if (!career) return;
    setCareer(rest(career));
  }, [career]);


  /**
   * Set or clear the photograph on your graphics.
   *
   * Functional update rather than reading `career` from the closure: this is
   * called from a control that can sit open across a save, and the picture is
   * the one piece of the career a stale copy would silently discard the rest of.
   */
  // Settings → Penalty run-up / Free-kick run-up (lib/star/runupStyles.ts): equip a style you own.
  const handleSetPenaltyRunup = useCallback((id: PenaltyRunupId) => {
    setCareer(c => (c ? { ...c, penaltyRunup: id } : c));
  }, []);
  const handleSetFreeKickRunup = useCallback((id: FreeKickRunupId) => {
    setCareer(c => (c ? { ...c, freeKickRunup: id } : c));
  }, []);

  // Settings → Your look (Style A 3D people): body, skin tone, hair colour.
  const handleSetLook3d = useCallback((look: Partial<Pick<CareerState["player"], "body3d" | "head3d" | "skinTone" | "hairColour">>) => {
    setCareer(c => (c ? { ...c, player: { ...c.player, ...look } } : c));
  }, []);
  // Every 3D scene builds YOUR player from this (lib/star/style3d/toon/bodies.ts).
  const yourHead3d = career ? yourToonHead(career.player) : undefined, yourBody3d = career ? yourToonBody(career.player) : undefined, yourSkin3d = career?.player.skinTone, yourHair3d = career?.player.hairColour;
  const yourShirtName = career?.player.nickname ?? career?.player.lastName, yourShirtNumber = career?.squadNumber;
  // your shop boots on your feet in every 3D place that dresses you in a kit (lib/star/wearables.ts)
  const yourBootId = career?.currentBoot?.id, yourBootLevel = career?.currentBoot?.level;
  useEffect(() => {
    setToonYou({ body: yourBody3d, head: yourHead3d, skin: skinToneHex(yourSkin3d), hair: hairColourHex(yourHair3d), name: yourShirtName, number: yourShirtNumber, boots: bootLookOf(yourBootId ? { id: yourBootId, level: yourBootLevel } : null) });
  }, [yourBody3d, yourHead3d, yourSkin3d, yourHair3d, yourShirtName, yourShirtNumber, yourBootId, yourBootLevel]);
  // your barber's cut and the beard grown this week (lib/star/barber.ts), on your 3D player everywhere
  const yourHairLook = career && yourHead3d ? yourHairLook3d(career, yourHead3d) : undefined;
  const yourHairKey = yourHairLook ? hairLookKey(yourHairLook) : "";
  useEffect(() => { setToonYou({ hairLook: yourHairLook }); }, [yourHairKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // the match ball you use (a Star Pass reward): set while drawing, so a screen's own ball is right on its first frame
  setBallCard(career?.equippedRewards?.ball);
  // an old save (or a new career): its hair and beard start growing from now, looking exactly as before
  const hairUnstarted = !!career && !career.hair;
  useEffect(() => { if (hairUnstarted) setCareer(c => (c && !c.hair ? withHairStarted(c, yourToonHead(c.player)) : c)); }, [hairUnstarted]);

  // test switches are for the team only: a player who changed one goes back to the normal setting, once (lib/star/teamSwitches.ts)
  useEffect(() => { void resetTeamSwitchesOnce(surelyNotAdmin); }, []);
  // the real moments your matches use, fetched quietly once a career is open (lib/star/fhr/preloadRealMoments.ts)
  const careerOpen = !!career;
  useEffect(() => (careerOpen ? preloadRealMoments() : undefined), [careerOpen]);

  const handleSetPortrait = useCallback((portrait: string | undefined) => {
    setCareer(c => (c
      ? { ...c, player: { ...c.player, ...(portrait ? { portrait } : { portrait: undefined }) } }
      : c));
  }, []);

  // Which saved goal replay is currently on screen — see the "goal-replay"
  // phase below and SettingsScreen's admin-only "Goal Replays" section.
  const [watchingReplay, setWatchingReplay] = useState<GoalReplay | null>(null);
  const handleGoalScored = useCallback((replay: GoalReplay) => {
    setCareer(c => (c ? addRecentGoal(c, replay) : c));
  }, []);
  // Goal videos (Leo, 7 Oct 2026): each goal's frame-by-frame recording,
  // kept on this device (lib/star/goalClip/store.ts). The match has already
  // put its id on the goal, so the feed finds it. Old recordings are trimmed,
  // never one a saved replay points at.
  const careerForClipsRef = useRef<CareerState | null>(null);
  careerForClipsRef.current = career;
  // ⭐ favourite goals (Leo's update part "seasonEnd"): every ⭐ button reads
  // and changes them through lib/star/favouriteGoalsStore.ts.
  const seasonEndOn = useLeoUpdate("seasonEnd");
  useEffect(() => {
    if (!seasonEndOn || !career) { unpublishFavourites(); return; }
    publishFavourites(career.goalLog ?? [], career.favouriteGoals ?? [], (id) => setCareer(c => (c ? toggleFavourite(c, id) : c)));
  }, [seasonEndOn, career?.goalLog, career?.favouriteGoals]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => unpublishFavourites(), []);
  // Leo's update switch follows the account (lib/star/leoUpdate.ts): the save
  // carries it between devices, and the newest change wins.
  const careerLeoAt = career?.leoUpdate?.at ?? -1;
  useEffect(() => {
    if (!career) return;
    const local = leoUpdateLocal();
    const saved = career.leoUpdate;
    if (saved && (saved.at ?? 0) > (local?.at ?? -1)) adoptLeoUpdate(saved);
    else if (local && local.at !== undefined && local.at !== saved?.at) setCareer(c => (c ? { ...c, leoUpdate: local } : c));
    const onChange = () => {
      const now = leoUpdateLocal();
      if (now) setCareer(c => (c && c.leoUpdate?.at !== now.at ? { ...c, leoUpdate: now } : c));
    };
    window.addEventListener(LEO_UPDATE_EVENT, onChange);
    return () => window.removeEventListener(LEO_UPDATE_EVENT, onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!career, careerLeoAt]);

  // Leo's 24 Oct update → the media pass (lib/star/media/updateFlags.ts): the
  // label fixes and Goal of the Month follow the switch; off = as on main.
  useEffect(() => {
    const sync = () => setMediaUpdate({ labelFixes: leoUpdateOn("bugFixes"), goalOfMonth: leoUpdateOn("goalOfMonth"), yourGoalVideo: leoUpdateOn("goalVideoNow"), footballTwitter: leoUpdateOn("footballTwitter"), coldEdits: leoUpdateOn("coldEdits") });
    sync();
    window.addEventListener("kib-leo-update", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("kib-leo-update", sync); window.removeEventListener("storage", sync); };
  }, []);

  // The goal-video maker starts during the match (speed pass, 22 Oct 2026):
  // its worker loads the figures then, so the feed after the match never waits.
  useEffect(() => {
    if (phase !== "match") return;
    if (!leoUpdateOn("feedSpeed")) return; // Leo's 24 Oct update: off, as on main
    const t = setTimeout(() => warmVideoMaker(), 8000);
    return () => clearTimeout(t);
  }, [phase]);

  const handleGoalClip = useCallback((track: GoalTrack) => {
    void putClip(track).then(() => {
      const c = careerForClipsRef.current;
      const keep = new Set([...(c?.savedReplays ?? []), ...(c?.recentGoals ?? [])].map(r => r.clipId).filter((x): x is string => !!x));
      // A season's goals until its reel is made, and the career's best 10 (goalLog.ts).
      // Leo's 24 Oct update only: off, the prune is exactly as before.
      if (leoUpdateOn("seasonReel") || leoUpdateOn("goalsGallery")) for (const id of protectedClipIds(c)) keep.add(id);
      // Your ⭐ favourites are never pruned (Leo's update part "seasonEnd").
      if (leoUpdateOn("seasonEnd")) for (const id of favouriteClipIds(c)) keep.add(id);
      return pruneClips(keep);
    });
  }, []);
  const handleWatchReplay = useCallback((replay: GoalReplay) => {
    setWatchingReplay(replay);
    setPhase("goal-replay");
  }, []);
  const handleSaveReplay = useCallback((index: number, replay: GoalReplay) => {
    setCareer(c => (c ? saveReplayToSlot(c, index, replay) : c));
  }, []);
  const handleDeleteSavedReplay = useCallback((id: string) => {
    setCareer(c => (c ? deleteSavedReplay(c, id) : c));
  }, []);

  const handleTrainingComplete = useCallback((stars: number) => {
    if (!career || !trainingSkill || trainingLevel === null) return;
    // Stars, not XP (Mikey, 25 Sep 2026): each NEW star on a level is worth
    // two thirds of a point at the start and less the better you get, age
    // makes no difference, and a pass also wins back points lost to decay or
    // age — see lib/star/trainingLevels.ts.
    const banked = applyLevelResult(career, trainingSkill, trainingLevel, stars).career;
    // The story's training day: each drill once, no energy, no session.
    // The story's two drills cost energy and sessions like any other (Mikey,
    // 24 Oct 2026: "instead of costing no energy it will cost a regular amount").
    const dayDrill = trainingDayOn(career) && trainingDayLeft(career).includes(trainingSkill);
    const updated: CareerState = {
      ...banked,
      // This is the "trained it" clock decaySkills reads — a session
      // resets it regardless of how much it actually gained, same as
      // real training: showing up is what keeps a skill maintained.
      lastTrainedWeek: { ...career.lastTrainedWeek, [trainingSkill]: career.week },
      energy: Math.max(0, career.energy - TRAINING_ENERGY_COST),
      // Recomputed below, once this session's achievement checks (a fresh
      // "max-technique" unlock, say) are final.
      starRating: career.starRating,
    };
    checkAndSetAchievements(updated);
    updated.starRating = computeStarRating(updated);
    toastRatingChange(starsNow(career), starsNow(updated));
    // A training session, not one of the week's actions (week.ts). Counted
    // for the unlock chain too: two drills open the League.
    const drilled = recordDrill(spendTrainingSession(updated), starStatus(career).total, starsNow(career));
    setCareer(dayDrill ? recordTrainingDayDrill(drilled, trainingSkill) : drilled);
    // v0.25 (game first): the first drill is a first step, and opens the
    // Shop (v0.25.1, Harry: "drop it from 2 forced training drills to 1").
    if (gameFirst(career) && !isStory(career) && career.unlocks!.drills + 1 === DRILLS_TO_OPEN_SHOP) {
      setChainPop({ label: "Complete a training drill", unlocked: "Shop unlocked" });
    }
    setTrainingSkill(null);
    setTrainingLevel(null);
    // A youth-team player's week is lived on his own screen, so training
    // from it comes back to it rather than dropping him on the first team's
    // skills page with no obvious way back.
    setPhase(career.placement?.kind === "youth" ? "youth" : "skills");
  }, [career, trainingSkill, trainingLevel]);

  // Committing to play is what actually banks whatever's left of the week —
  // every unspent action credited as if Rest had been pressed for it (see
  // projectedEnergy, week.ts), applied for real here rather than merely
  // shown as a preview, so the team sheet, selection and the match itself
  // all run on the same number the pre-match screen just promised. Nothing
  // is spent by simply looking at the pre-match screen or backing out of it —
  // only by actually kicking off.
  const handlePlayMatch = useCallback(() => {
    if (!career || !nextFixture) return;
    setCareer({ ...career, weekActions: 0, energy: projectedEnergy(career) });
    setPhase("match");
  }, [career, nextFixture]);

  // Left out of the squad. The match still happens — it just happens without
  // you — and the week costs you sharpness while the manager softens a little.
  const handleWatchFromStands = useCallback(() => {
    if (!career || !nextFixture) return;
    const { career: next, newlyUnlocked, goals } = simulateMissedFixture(career, nextFixture);
    toastAchievements(newlyUnlocked);
    toastRatingChange(starsNow(career), starsNow(next));
    setCareer(next);
    // Your nation's match, watched on TV (not picked): show how it went.
    if (nextFixture.watch) {
      setWatchedFixture(next.fixtures.find((f) => f.intlId === nextFixture.intlId && f.played) ?? null);
      setPhase("intl-watched");
      return;
    }
    // The score, then the same screens as after a match you played: the cup
    // results, the draw, a contract offer (continueAfterMatch; card K19).
    const played = next.fixtures.find((f) => f.week === nextFixture.week && (f.kind ?? "league") === (nextFixture.kind ?? "league") && f.opponent === nextFixture.opponent && f.played);
    if (played) {
      setLastMatchStats(null);
      setPlayedFixture(played);
      setWatched({
        fixture: played,
        myTeam: played.kind === "international" ? nationOf(career) : career.player.club,
        competition: played.kind && played.kind !== "league" ? fixtureLabel(played) : leagueNameFor(divisionOf(career)),
        away: selectionFor(career).away,
        goals,
        why: whyOut(career),
      });
      setPhase("watched");
      return;
    }
    setActiveNav("home");
    setPhase("dashboard");
  }, [career, nextFixture]);

  // ═══════════════════════════════════════════════════════════════════
  //  THE YOUTH TEAM (lib/star/youth.ts)
  // ═══════════════════════════════════════════════════════════════════

  /**
   * A WEEK IN THE YOUTH TEAM.
   *
   * Two real things, in this order, and nothing invented in between:
   *
   *  1. The first team play their fixture without you. That is exactly
   *     `simulateMissedFixture` — the same call "Watch from the stands"
   *     makes — because being in the youth team IS being left out of the
   *     squad. The table moves, the cups move, the wage is paid, the week
   *     rolls over.
   *  2. You play yours. `playYouthMatch` produces a real scoreline, your
   *     own goals and assists against the level you are actually at, a
   *     rating and the coach's verdict; `applyYouthWeek` writes them onto
   *     the spell and moves the promotion meter.
   *
   * The youth goals stay on the SPELL and never touch `seasonStats` — a
   * youth goal is not a first-team goal and must never reach the Golden
   * Boot, Player of the Month or your career record.
   */
  const handleYouthWeek = useCallback(() => {
    if (!career || career.placement?.kind !== "youth") return;
    // ── The club's season has finished ──
    //
    // There is no fixture left to be left out of, and rolling the week on
    // regardless would leave a youth player playing youth matches into an
    // empty August forever while the season never turned over. The dashboard
    // is where the End of Season prompt lives, so that is where he goes —
    // the season ends for a youth-team player exactly when it ends for
    // everybody else.
    if (!nextFixture && career.fixtures.length > 0) {
      setActiveNav("home");
      setPhase("dashboard");
      return;
    }
    let base = career;
    if (nextFixture) {
      const { career: next, newlyUnlocked } = simulateMissedFixture(career, nextFixture);
      toastAchievements(newlyUnlocked);
      base = next;
    } else {
      // A career with no fixture list at all — not reachable through the
      // game, since a placement always follows `attachClub`. The week still
      // has to end rather than the screen doing nothing.
      base = { ...career, week: career.week + 1, ...startNewWeek() };
    }
    const match = playYouthMatch(base, mulberry32(base.season * 10007 + base.week * 131 + 4409));
    setCareer(applyYouthWeek(base, match));
  }, [career, nextFixture]);

  /**
   * ENTRY POINT 1 — nobody offered terms.
   *
   * Signs you into a real club's youth team on a real youth wage — which is
   * `weeklyWageFor(club, division, 0)`, the bottom of that club's own band
   * on the one wage curve the whole game uses, not a new figure (see
   * `YOUTH_STANDING`, youth.ts). Returns the phase to go to, so the caller
   * stays a one-liner; the free-agent life is still where you land when even
   * a youth team says no.
   */
  /**
   * WHO, IF ANYBODY, WOULD TAKE YOU INTO THEIR YOUTH TEAM.
   *
   * Computed here rather than only inside `youthOrFreeAgent` so the offers
   * screen can SAY it before you press the button. `youthTakerFor` is a pure
   * function of the trial's score and its seed, so this is exactly the club
   * that will sign you — not a second guess at it — and the one seed
   * expression lives in one place so the two can never drift apart.
   *
   * Null means the genuine bottom of the game: a trial nobody wanted at all,
   * and the free-agent life is still what happens there.
   */
  const youthTaker = useMemo(
    () => (career?.trial
      ? youthTakerFor(trialScore(career.trial), mulberry32(career.trial.seed ^ 0x9e11))
      : null),
    [career?.trial],
  );

  const youthOrFreeAgent = useCallback((): StarPhase => {
    if (!career?.trial) return "free-agent";
    const taker = youthTaker;
    if (!taker) return "free-agent";
    const wage = youthWage(taker.club, taker.division);
    const signed = attachClub(career, taker.club, taker.clubs, taker.division, wage);
    // The whole league has teams at once, with no download (standInSquads.ts).
    setCareer(withStandInSquads({
      ...signed,
      contract: {
        club: taker.club,
        wage,
        goalBonus: goalBonusFor(wage),
        assistBonus: assistBonusFor(wage),
        // A scholarship, not a professional deal. Two seasons rather than
        // one deliberately: a fresh trialist takes a measured 27-51 weeks to
        // force his way up (tests/star/youth.mts), and a one-season deal
        // would drop a player who is halfway up the meter straight onto the
        // contract-renewal screen mid-climb.
        seasonsRemaining: 2,
      },
      agreedTerms: undefined,
      placement: startYouthSpell(taker.club, taker.division, "trial"),
    }));
    setActiveNav("home");
    fetchRealSquad(taker.club).then(squad => {
      setCareer(c => (c && c.player.club === taker.club ? { ...c, squad } : c));
    });
    fetchLeagueSquads(taker.clubs).then(fresh => {
      setCareer(c => (c ? swapInSquads(c, fresh) : c));
    });
    return "youth";
  }, [career, youthTaker]);

  /** The way out. A real contract on the real wage curve — see
   *  `promoteFromYouth`. */
  const handleYouthPromotion = useCallback(() => {
    if (!career || !readyForPromotion(career)) return;
    setCareer(promoteFromYouth(career));
    setActiveNav("home");
    setPhase("dashboard");
  }, [career]);

  /**
   * ENTRY POINT 2 — dropping a first-teamer whose form has gone.
   *
   * Called on the career AFTER a match has been credited, which is the only
   * moment `career.form` can have changed. Returns the career untouched in
   * every case but a run of very poor games (see `afterClubMatch`), so this is
   * a no-op for the overwhelming majority of weeks.
   */
  const applyFormCollapse = useCallback((next: CareerState): CareerState => {
    // First the manager's last warning, then the drop; Home says each (YouthNotice; card K15).
    return afterClubMatch(next);
  }, []);

  // Pop the achievement toast for ids the reducers already appended to state.
  const toastAchievements = (ids: string[]) => {
    if (ids.length > 0) {
      for (const id of ids) shownAchRef.current.add(id);
      setUnlockedAchievements(ids);
      setOffMatchAch(was => addAchCards(was, { items: achievementCards(ids) }));
      setTimeout(() => setUnlockedAchievements([]), 3000);
    }
  };

  // For handlers that build state inline: append newly-earned achievements + toast.
  // Kept for the handlers that call it: the central check below now unlocks
  // and shows every achievement earned away from a match, star bar and all.
  const checkAndSetAchievements = (_state: CareerState) => {};

  // THE CENTRAL CHECK (Mikey, 13 Oct 2026: a shop purchase's achievement
  // only unlocked, and moved the star rating, after the next match). Any
  // change to the career outside a match: newly earned achievements unlock
  // at once, the star rating is brought up to date, and the pop-up shows the
  // star bar filling. Match achievements are still credited with the match
  // (creditMatchResult), so they are never found here twice.
  useEffect(() => {
    if (!career || !hydrated || phase === "match") return;
    const ids = checkNewAchievements(career);
    if (ids.length === 0) return;
    const before = starStatus(career);
    const unlocked = { ...career, achievements: [...career.achievements, ...ids] };
    const next = withStars({ ...unlocked, starRating: computeStarRating(unlocked) });
    const after = starStatus(next);
    for (const id of ids) shownAchRef.current.add(id);
    setCareer(next);
    setOffMatchAch(was => addAchCards(was, {
      items: achievementCards(ids),
      star: { from: { stars: before.stars, toNext: before.toNext }, to: { stars: after.stars, toNext: after.toNext } },
    }));
  }, [career, hydrated, phase]);

  // The visible moment a rating change asked for — requested directly,
  // "not just a number quietly drifting". Compares the ROUNDED display
  // value (1 decimal, what the star bar itself shows), not the raw float,
  // so this never fires for a change too small to actually see. Increases
  // only — a rating that ticks down from aging decay is real and correct,
  // but is not the kind of moment worth a celebratory banner for.
  const toastRatingChange = (from: number, to: number, banner = true) => {
    // The star rating is a whole number, 1-100 (starPoints.ts).
    const fromShown = Math.floor(from);
    const toShown = Math.floor(to);
    if (toShown <= fromShown) return;
    // Every ten (20, 30 …) gets the full screen; anything less, the banner.
    if (Math.floor(toShown / 10) > Math.floor(fromShown / 10)) setNewStar(Math.floor(toShown / 10) * 10);
    if (!banner) return;
    sfx("level-up");
    setRatingChange({ from: fromShown, to: toShown });
    setTimeout(() => setRatingChange(null), 3000);
  };

  // `readied` is the career the match was played from — the Sim button
  // (item 36) hands it over, the way handlePlayMatch readies the week first.
  const careerNow = career;
  const handleMatchComplete = useCallback((stats: MatchStats, readied?: CareerState) => {
    if (!nextFixture) return;
    const career = readied ?? careerNow;
    if (!career) return;
    setLastMatchStats(stats);
    setPlayedFixture(nextFixture);
    const credited = creditMatchResult(career, nextFixture, stats);
    setBootsJustWoreOut(career.currentBoot.matches > 0 && credited.career.currentBoot.matches === 0);
    const { newlyUnlocked, potmAwarded } = credited;
    // The first game opens the Shop (Harry, P70: "play a game first and then come back").
    // v0.25 (game first): it opens Training and Achievements; Sponsors open with your first offer (unlocks.ts).
    let next = recordFirstMatch(credited.career);
    pushNews(...newsForMatch(career, next, nextFixture, nextFixture.kind && nextFixture.kind !== "league" ? fixtureLabel(nextFixture) : null));
    // The star rating shown is the career one (starPoints.ts).
    const starNext = starStatus(next);
    const earned = matchStarPoints(career, nextFixture, stats);
    setLastStarChange({ from: starsNow(career), to: starNext.stars });
    {
      const pick = (c: CareerState) => ({ boss: c.relationships.boss, team: c.relationships.team, fans: c.relationships.fans });
      setLastRelChange({ before: pick(career), after: pick(next) });
    }
    // Everything that moved the rating, not just the match (starGain).
    const gain = starGain(career, next);
    setLastMatchStar({ sp: earned.total, base: earned.base, mult: earned.mult, toNext: starNext.toNext, fromNext: starStatus(career).toNext, gate: starNext.gate?.need,
      total: gain.total, extra: gain.lines.filter(l => l.cat !== "match").map(l => ({ label: l.label, sp: l.sp, n: l.n })),
      held: starNext.held, carried: starNext.carried });
    // Shown one at a time on the post-match screen (PostMatch.tsx), not as a toast on Home.
    setLastMatchAch(newlyUnlocked);
    // …as pop-ups with no Next button (v0.24, P2-84).
    setMatchToasts(newlyUnlocked.flatMap(id => { const a = ACHIEVEMENTS.find(x => x.id === id); return a ? [{ label: a.label, description: a.description }] : []; }));
    // The energy the rest days give back before the next match (P2-82): where
    // the bar ended in the match, against where it is now.
    if (stats.endEnergy !== undefined) setEnergyBack(Math.max(0, Math.round(next.energy - Math.max(0, Math.min(100, stats.endEnergy)))));
    else setEnergyBack(null);
    // The post-match bar already shows the rise, so no banner on Home afterwards.
    toastRatingChange(starsNow(career), starNext.stars, false);
    // The world reacts. Generated once, here, from the career on both sides of
    // the match — "went top" is a comparison and the after state cannot make it.
    // An international has its own cast and lines (feed.ts generateForInternational):
    // the nation's account, the press, you — never the club's accounts or storylines.
    next.media = nextFixture.kind === "international"
      ? generateForInternational(career, next, nextFixture, stats, nationOf(career), nationKits(nationOf(career)).home, nationStrength(nationOf(career)))
      : generateForMatch(career, next, nextFixture, stats);
    // Goal of the Month you won: a small boost with the fans (media/goalOfMonth.ts).
    if (leoUpdateOn("goalOfMonth")) { const b = applyGoalOfMonthBoost(next); next.relationships = b.relationships; next.media = b.media; }
    // Your match's videos start being made now, in the background, so they
    // are ready when the feed opens (lib/star/goalClip/premake.ts).
    if (leoUpdateOn("feedSpeed")) { const seen = new Set((career.media?.posts ?? []).map(p => p.id)); void premakeFeedVideos((next.media?.posts ?? []).filter(p => !seen.has(p.id))); }
    // …and so does the rest of the division, the same week — `next.results`
    // already carries every OTHER fixture `playLeagueWeek` simulated
    // alongside yours (empty on a cup/Europe/international week, when the
    // domestic round doesn't run at all); only those belong to the new
    // England-wide tab, since yours is already covered above.
    const restOfWeek = (next.results ?? []).filter(
      r => r.week === nextFixture.week && r.home !== career.player.club && r.away !== career.player.club,
    );
    if (restOfWeek.length) {
      next.media = generateForLeagueWeek({ ...next, media: next.media }, restOfWeek);
    }
    // …and again if the month ended with it, so the award is its own moment in
    // the feed rather than a line buried under the match report.
    if (potmAwarded) {
      const place = potmAwarded.isYou ? "won it"
        : potmAwarded.yourPlace ? `${potmAwarded.yourPlace}${["st", "nd", "rd"][potmAwarded.yourPlace - 1] ?? "th"} on the shortlist`
        : "not shortlisted";
      next.media = generateForCareer(
        { ...next, media: next.media },
        {
          kind: "award",
          won: potmAwarded.isYou,
          award: `${potmAwarded.monthName} Player of the Month`,
          detail: potmAwarded.isYou
            ? `${potmAwarded.goals} goals and ${potmAwarded.assists} assists in ${potmAwarded.monthName}.`
            : `${potmAwarded.winner} of ${potmAwarded.club} takes it — ${potmAwarded.goals} goals. You were ${place}.`,
        },
        `potm-${potmAwarded.season}-${potmAwarded.month}`,
      );
    }
    if (potmAwarded?.isYou) setPotmWin(potmAwarded);
    // A run of bad enough games, and the manager stops picking you at all —
    // which now means the youth team rather than the door. A no-op in every
    // week but a real run; see `afterClubMatch` (youth.ts). An international is not the club manager's.
    setCareer(nextFixture.kind === "international" ? next : applyFormCollapse(next));
    setPhase("post-match");
  }, [careerNow, nextFixture, applyFormCollapse, pushNews]);

  // Item 36 (v0.15): "Sim this match" — the unseen match plays out and each
  // chance that comes to you is settled by your skills (lib/star/simMatch.ts),
  // then it is credited exactly like a played match.
  const handleSimMatch = useCallback(() => {
    if (!career || !nextFixture) return;
    // Readied exactly as handlePlayMatch readies a played match: the week's
    // actions spent and the rest days' energy banked.
    const readied: CareerState = { ...career, weekActions: 0, energy: projectedEnergy(career) };
    const sel = selectionFor(readied);
    const bootOn = readied.currentBoot.matches > 0;
    const stats = simulateOwnMatch(readied, nextFixture, {
      selection: sel,
      duties: setPieceDuties(readied, sel.status),
      skills: {
        power: Math.min(100, readied.skills.power + (bootOn ? readied.currentBoot.power : 0)),
        technique: Math.min(100, readied.skills.technique + (bootOn ? readied.currentBoot.technique : 0)),
      },
    });
    handleMatchComplete(stats, readied);
  }, [career, nextFixture, handleMatchComplete]);

  // The end of a season, reachable from the post-match screen and — after a
  // refresh dropped you on the dashboard — from the dashboard prompt too.
  // awardLeagueTrophyIfWon is idempotent, so arriving twice is safe.
  const endSeason = useCallback((from: CareerState) => {
    const { career: awarded } = awardLeagueTrophyIfWon(from);
    // Read off BEFORE anything downstream (advanceSeason, a few screens from
    // here) wipes every season-long tally back to zero — see the file header
    // in lib/star/seasonAwards.ts for why this can't wait until the trophy
    // winners themselves are ready to show.
    const next = { ...awarded, lastSeasonAwardStats: computeSeasonAwardStats(awarded) };
    setCareer(next);
    setActiveNav(null);
    // The season's awards first (card K3): who won what, before you pick a club.
    // Then handleSeasonAwardsContinue: "Your season", the Ballon d'Or, the window.
    setPhase("season-awards");
  }, []);
  // The reel was watched or skipped: its recordings may now be pruned
  // (goalLog.ts protectedClipIds), and on to the Ballon d'Or.
  const handleReelDone = useCallback(() => {
    setCareer(c => (c ? { ...c, reelDoneSeason: c.season } : c));
    setPhase("ballon-dor");
  }, []);
  const handleSeasonEnd = useCallback(() => {
    if (career) endSeason(career);
  }, [career, endSeason]);

  /**
   * Everything that happens between the final whistle and the next week, run
   * against a career you hand it.
   *
   * It takes the career as an argument rather than reading it out of the
   * closure, and that is the whole point. The press conference interrupts this
   * flow and then resumes it — and when it resumed by calling back into a
   * closure captured BEFORE the answer was applied, every branch that writes
   * state wrote a career that predated the answer. Reply to the press and then
   * hit the end of a season, or a contract offer, and the relationships you had
   * just moved were silently rolled back.
   */
  const continueAfterMatch = useCallback((from: CareerState, askPress: boolean, skipDraw = false) => {
    // Press conferences turned off for now, on request — the plumbing
    // (pressQuestionFor, PressConference, phase "press") is untouched and
    // ready to switch back on by restoring the askPress check this used to
    // open with.

    // A transfer window just closed — the whole division's business, all at
    // once, exactly the "Deadline Day" moment the real calendar builds
    // toward. `lastTransferWindowKey` moves the instant creditMatchResult
    // runs a window (see careerFlow.ts); this only checks whether that key
    // has actually been SHOWN yet, so it fires exactly once per window
    // regardless of which match happened to be the one that closed it, and
    // survives a refresh mid-flow instead of depending on this render still
    // remembering "a window just closed". A window that never ran at all
    // (season 1's summer, deliberately skipped so the hand-curated starting
    // rosters aren't immediately overwritten) leaves both fields seeded to
    // the same value in makeInitialCareer, so there is nothing here to show.
    if (from.lastTransferWindowKey && from.lastTransferWindowKey !== from.deadlineDayShownFor) {
      setPhase("deadline-day");
      return;
    }

    // The match just played was a knockout tie — domestic cup or European —
    // and advancing drew what comes next: cupState/euroState already carry it
    // (settleCupTie / settleEuro draw synchronously). Show that draw before
    // moving on, the same way the real competitions redraw the instant your
    // tie is settled; this is a replay of it, not a second draw. Not the
    // domestic final: with one tie left there is nothing to draw, the pairing
    // is just whoever won the semis. `skipDraw` is set on the way back IN
    // from that screen so this does not loop.
    // Cup and European round-ups (Mikey, 8 Oct 2026): the whole round's
    // results, and from the last sixteen the bracket, after each of your
    // knockout matches; the league-phase table splitting in Europe.
    const ko = playedFixture ? knockoutRoundupFor(from, playedFixture) : null;
    if (ko && !koShown.current.has(ko.key)) {
      koShown.current.add(ko.key);
      setCareer(from);
      setPendingKo(ko);
      setPhase("knockout-roundup");
      return;
    }

    // The summer tournament: your group table or the knockout road, after
    // every one of your tournament matches.
    if (playedFixture?.kind === "international" && playedFixture.round
      && from.tournament?.season === from.season && playedFixture.competition === from.tournament.competition) {
      const key = `tourn:${from.season}:${playedFixture.week}`;
      if (!koShown.current.has(key)) {
        koShown.current.add(key);
        setCareer(from);
        setPhase("intl-tournament-table");
        return;
      }
    }

    if (!skipDraw && playedFixture) {
      const cupCompetition = playedFixture.competition === "FA Cup" || playedFixture.competition === "League Cup"
        || playedFixture.competition === "Lower League Trophy"
        ? playedFixture.competition : null;
      if (cupCompetition) {
        const state = from.cupState?.find((s) => s.competition === cupCompetition);
        const round = state ? currentRound(state) : null;
        // (a first leg leaves the round unplayed but is not a fresh draw)
        const freshlyDrawn = round && round.ties.length >= 2 && round.ties.every((t) => t.hs === undefined && !t.legs?.length);
        // Only a draw you're in (v0.15 item 32) — knocked out, the next
        // round is drawn without you and the game moves straight on.
        const youreIn = !!round && round.ties.some((t) => t.home === from.player.club || t.away === from.player.club);
        // From the quarter-finals the bracket has already shown the draw.
        const r16 = state ? lastSixteenIndex(state) : -1;
        const shownInBracket = !!state && state.rounds.length - 1 > r16;
        if (freshlyDrawn && round && youreIn && !shownInBracket) {
          setPendingDraw({ competition: cupCompetition, round });
          setPhase("draw");
          return;
        }
      }

      // Champions/Europa League: the knockout draws one opponent at a time
      // (drawTie in euro.ts), not a whole round of ties like the domestic
      // cups — so this reveal is always a single "you v opponent" tie. Same
      // freshly-drawn test: a tie whose legs are all still unplayed is one
      // that was JUST drawn by this match's result (the league-phase finish
      // drawing the first knockout tie, or a won tie drawing the next round);
      // an in-progress or just-finished tie is excluded automatically because
      // its first leg (or the tie itself) already has a score.
      const isEuroKnockout = playedFixture.kind === "europe"
        && (playedFixture.competition === "Champions League" || playedFixture.competition === "Europa League");
      if (isEuroKnockout && from.euroState && !from.euroState.bracket) {
        const tie = currentTie(from.euroState);
        const freshlyDrawn = tie && tie.legs.every((l) => l.us === undefined);
        if (freshlyDrawn && tie) {
          setPendingDraw({
            competition: from.euroState.competition,
            round: { name: tie.round, ties: [{ home: from.player.club, away: tie.opponent }] },
          });
          setPhase("draw");
          return;
        }
      }
    }

    // Play-offs (Mikey, 8 Oct 2026): the bracket so far before each of your
    // play-off matches, and once more when your run is over.
    if (from.playOffState) {
      const upcoming = nextFixtureFor(from);
      const runOver = !!from.playOffState.yourRunOver && playedFixture?.kind === "playoff";
      const key = upcoming?.kind === "playoff" ? `${from.season}:${upcoming.round}:${upcoming.week}`
        : runOver ? `${from.season}:end` : null;
      if (key && roundupShown.current !== key) {
        roundupShown.current = key;
        setCareer(from);
        setPhase("playoff-roundup");
        return;
      }
    }

    const remaining = from.fixtures.filter((f) => !f.played).length;
    if (remaining === 0) {
      // Home, where "End of Season 🏆" waits: you end the season yourself.
      // Going straight into the awards skipped that moment (Mikey's
      // playtest, 8 Oct 2026: "didn't let me press end the season").
      setCareer(from);
      setActiveNav("home");
      setHomePage(1);
      setPhase("dashboard");
      return;
    }

    // An international break has come round: the national manager names his
    // squad before the next club match (lib/star/international.ts).
    if (periodDue(from) !== null) {
      setCareer(from);
      setPhase("intl-callup");
      return;
    }

    // Mid-season contract offer — fires when the club wants to lock in a player
    // who has hit a star milestone or maintained exceptional form for 5+ matches.
    const earlyOffer = behindPayOfferDue(from) ? "league" as const : checkForContractOffer(from);
    if (earlyOffer) {
      setCareer(markContractOfferUsed(from, earlyOffer));
      setContractOfferReason(earlyOffer);
      setPhase("contract-renewal");
      return;
    }

    // Dilemmas turned off for now, on request — the plumbing (pickDilemma,
    // DilemmaModal, phase "dilemma") is untouched and ready to switch back on
    // by restoring the roll this used to make here.

    // Always Home after a match (Mikey's phone test, 17 Nov 2026, 39:38: "it
    // should always start on the homepage when you come back out from the
    // game"): the swipe pages remembered Stats from before kick-off.
    setActiveNav("home");
    setHomePage(1);
    setPhase("dashboard");
  }, [endSeason, playedFixture, lastMatchStats]);

  /**
   * Out of the ground.
   *
   * The papers react before they ask you about it, so the feed sits between the
   * stats and the press conference. It is skipped when the match produced
   * nothing worth reading, which a 0-0 in September genuinely can.
   */
  const handlePostMatchContinue = useCallback(() => {
    if (!career) return;
    // A per-device preference (Settings → Post-Match Reactions), not game
    // data — requested directly: after the rating/money screen, some
    // players would rather go straight back to the dashboard than always
    // pass through the phone screen. A simmed match (item 36) always goes
    // straight back home.
    // No reactions before you have a phone to read them on (Mikey's playtest, 24 Oct 2026).
    if (!lastMatchStats?.simmed && getPostMatchReactionsEnabled() && hasFreshMedia(career) && isOpen(career, "phone")) { setPhase("media"); return; }
    continueAfterMatch(career, !pressQuestion);
  }, [career, continueAfterMatch, pressQuestion, lastMatchStats]);

  // Tapping a post's heart in the phone feed — saved on the post, so it
  // stays liked when you come back.
  const handleToggleLike = useCallback((postId: string) => {
    setCareer(c => (c ? toggleLike(c, postId) : c));
  }, []);
  // Goal of the Month: your vote in the poll (lib/star/media/goalOfMonth.ts).
  const handleVote = useCallback((postId: string, index: number) => {
    setCareer(c => (c ? voteGoalOfMonth(c, postId, index) : c));
  }, []);

  const handleMediaContinue = useCallback(() => {
    if (career) continueAfterMatch(career, !pressQuestion);
  }, [career, continueAfterMatch, pressQuestion]);

  const handlePressAnswer = useCallback((o: PressOption) => {
    if (!career) return;
    const answered: CareerState = {
      ...career,
      relationships: {
        ...career.relationships,
        boss: clampRel(career.relationships.boss + o.boss),
        team: clampRel(career.relationships.team + o.team),
        fans: clampRel(career.relationships.fans + o.fans),
      },
      happiness: clampRel(career.happiness + (o.happiness ?? 0)),
    };
    setCareer(answered);
    setPressQuestion(null);
    // Straight back into the flow it interrupted — carrying the answer with it,
    // rather than through a setTimeout into a closure that never saw it.
    continueAfterMatch(answered, false);
  }, [career, continueAfterMatch]);

  const handleDilemmaChoose = useCallback((effects: DilemmaEffect) => {
    if (!career || !currentDilemma) return;
    let next = applyEffects(career, effects);
    next.seenDilemmas = [...next.seenDilemmas, currentDilemma.id];
    checkAndSetAchievements(next);
    setCareer(next);
    setCurrentDilemma(null);
    setActiveNav("home");
    setPhase("dashboard");
  }, [career, currentDilemma]);

  // ── A division you have not played before needs its dressing rooms ──
  //
  // Promotion and relegation replace most of the clubs around you (see
  // lib/star/promotion), and advanceSeason deliberately drops the squads of
  // the ones you have left behind rather than carrying dead weight. This
  // notices whichever clubs are in your league table with no squad against
  // them — after a rollover, after a transfer, after a save that predates
  // any of it — and fetches exactly those, merging rather than replacing so
  // the clubs you kept keep this season's goals.
  useEffect(() => {
    if (!career?.league?.length) return;
    const have = new Set((career.leagueSquads ?? []).map(s => s.club));
    const missing = career.league.map(t => t.name).filter(n => !have.has(n));
    if (missing.length === 0) return;
    // Stand-ins now, so no team sheet waits for signal; the download swaps in when it lands.
    setCareer(c => (c ? withStandInSquads(c) : c));
    fetchLeagueSquads(missing).then((fresh) => {
      setCareer(c => {
        if (!c) return c;
        // Nobody the career has already moved to another club comes back
        // with his day-one club too.
        const clean = withoutPlayersElsewhere(ageFetchedForCareer(c, fresh), [...(c.leagueSquads ?? []), ...(c.externalSquads ?? [])]);
        return swapInSquads(c, clean);
      });
    });
    // Keyed on the club list itself, so it re-runs exactly when the division
    // changes rather than on every state change.
  }, [career?.league?.map(t => t.name).join("|"), career?.leagueSquads?.length]);

  // A club's strength in the cups and Europe is the one in the league table (lib/star/opponentStrength.ts):
  // read again whenever the squads or the table change, and when an old save opens.
  useEffect(() => { setCareer(c => (c ? withLiveOpponents(c) : c)); }, [career?.league, career?.leagueSquads, career?.externalSquads]);

  // ── Your own club's full roster, not just its best twenty-ish ──
  //
  // Every entry in career.leagueSquads — the fetch above included — is built
  // with buildLeagueSquad's DEFAULT keepAll=false: a fixed slot template that
  // keeps only the single best fit per position, same lossy shape
  // career.squad itself uses. Fine for the other nineteen clubs, which only
  // ever need to answer "who's good enough to start or rotate in" — wrong for
  // your OWN club, because matchdayFor/fillMissingFromFullRoster fall back to
  // THIS exact entry to find a real player the /lineups builder placed in the
  // XI who lost the twenty-slot competition. The lineup builder itself has no
  // such limit (it fetches with keepAll=true — see app/lineups/page.tsx), so
  // it can save a lineup naming someone your own club's entry never kept —
  // and there was nowhere left to find him. Reported directly, twice, on a
  // brand new career: the lineup's own CDM never took the pitch, and the man
  // he should have replaced was never even on the bench.
  //
  // Re-fetched (merged, not replaced — goals/assists already on the books
  // survive via mergeLeagueSquadStats) every time the club you play for is
  // seen, which covers a fresh career, an existing save reopened, and a
  // transfer to a new club in one mechanism rather than three. Cheap: one
  // extra single-club request, and only when the club actually changes.
  const upgradedOwnClubRef = useRef<string | null>(null);
  useEffect(() => {
    const club = career?.player.club;
    if (!club || upgradedOwnClubRef.current === club) return;
    upgradedOwnClubRef.current = club;
    let alive = true;
    fetchLeagueSquads([club], undefined, true).then(([full]) => {
      // A failed fetch falls back to a fully INVENTED squad (generatedSquad,
      // ids prefixed "gen:") — better than nothing for a club with no
      // dressing room at all, but not something that should ever overwrite a
      // real, already-fetched roster just because this one request hiccuped.
      if (!alive || !full || full.players.some(p => p.id.startsWith("gen:"))) return;
      setCareer(c => {
        if (!c || c.player.club !== club) return c;
        // Added to, never replaced: the club's transfers this career stay.
        const current = (c.leagueSquads ?? []).find(s => s.club === club);
        const elsewhere = [...(c.leagueSquads ?? []), ...(c.externalSquads ?? [])].filter(s => s.club !== club);
        const merged = addFullRoster(ageFetchedForCareer(c, [full])[0], current, elsewhere);
        const already = !!current;
        const leagueSquads = already
          ? (c.leagueSquads ?? []).map(s => (s.club === club ? merged : s))
          : [...(c.leagueSquads ?? []), merged];
        return { ...c, leagueSquads };
      });
    });
    return () => { alive = false; };
  }, [career?.player.club]);

  // ── Free agents, for a save that predates them ──
  //
  // handleProfileComplete already fetches these for a brand new career; this
  // is the same fetch for one loaded from before freeAgents existed on
  // CareerState at all. `undefined` (never fetched) and `[]` (fetched, and
  // genuinely nobody is out of contract right now) are different states on
  // purpose — only the first should ever trigger this.
  useEffect(() => {
    if (!career || career.freeAgents !== undefined) return;
    let alive = true;
    fetchFreeAgents().then((freeAgents) => {
      if (!alive) return;
      setCareer(c => (c && c.freeAgents === undefined ? { ...c, freeAgents } : c));
    });
    return () => { alive = false; };
    // Two booleans, not the career object or the array itself — both flip
    // exactly once, at "a career now exists" and "it has been fetched",
    // which is the only two transitions this needs to notice.
  }, [!!career, career?.freeAgents === undefined]);

  // ── What went up and down, before anything else ──
  //
  // Shown whether or not it involved you: a division changing shape around
  // you is news even from mid-table. A forced contract renewal still wins,
  // because that one is a decision rather than a report — the ladder is
  // waiting on the other side of it via the dashboard. Split out of
  // rollOverSeason so the season-awards screen can land here too, once the
  // player is done looking at what the season handed out.
  const continueAfterRollover = useCallback((next: CareerState) => {
    // The "divisions have changed" page (LadderScreen) is skipped (Mikey,
    // 2 Nov 2026): the season review's trophy list shows every final table.
    if (next.contract.seasonsRemaining <= 0) {
      setPhase("contract-renewal");
    } else {
      setActiveNav(null);
      setPhase("dashboard");
    }
  }, []);

  // Rolling into the next season, once anything that happens BETWEEN seasons is
  // out of the way. Split out because three different screens end here.
  // `justTransferred` is separate from `forcedRelegationMove` — a plain,
  // voluntary transfer-window acceptance is ALSO "just transferred" even
  // though it never touches the relegation-move screen. See advanceSeason's
  // own doc on why this has to reach it.
  const rollOverSeason = useCallback((from: CareerState, userWon: boolean, forcedRelegationMove = false, justTransferred = false) => {
    const { career: rolled, newlyUnlocked } = advanceSeason(from, userWon, justTransferred, { noSackAfterPromotion: leoUpdateOn("bugFixes") });
    // A loan runs for a season and then it is over, whichever way the target
    // went. `endLoan` leaves a youth spell alone — a youth-team player is
    // still a youth-team player in August — and only rewrites the contract
    // for somebody who is genuinely still at the club he was loaned to.
    const next = endLoan(rolled);
    // This season's records go to the round-up; the new season starts a fresh list.
    next.lastSeasonRecords = from.seasonRecords ?? [];
    next.seasonRecords = [];
    toastAchievements(newlyUnlocked);
    toastRatingChange(starsNow(from), starsNow(next));
    // Your first Premier League season: the rival for the Golden Ball arrives (goldenRival.ts).
    if (next.goldenRival && !from.goldenRival) { const n = rivalNews(next); if (n) pushNews(n); }
    // ── A club you just SIGNED for is not "promoted" ──
    //
    // Getting here via a forced relegation move means `from.player.club` is
    // already the new club chosen on the RelegationMove screen — that screen,
    // plus the transfer media post, already told this story. If that new
    // club happens to be a Premier League side, resolveLadder still reads it
    // as your division changing (it has no way to know a signing decision
    // isn't a ladder outcome), which would otherwise put "Chelsea are
    // promoted" on the banner below for a club that was never anywhere near
    // the play-offs. yourMove is the only thing that banner reads.
    if (forcedRelegationMove && next.ladderNews) {
      next.ladderNews = { ...next.ladderNews, yourMove: null };
    }
    // ── The close season has a media cycle too ──
    //
    // Career moments go through exactly the same pipeline as a match: same
    // events, same accounts, same templates. A sacking, a Ballon d'Or and a
    // hat-trick are the same shape of thing to the engine, which is the whole
    // reason there is one engine rather than two.
    if (userWon) {
      next.media = generateForCareer(next, { kind: "ballon-dor", won: true, total: next.ballonDorWins }, "bdor");
    }
    const honours = (next.awards ?? []).filter(a => a.season === from.season);
    for (const a of honours) {
      next.media = generateForCareer({ ...next, media: next.media },
        { kind: "award", won: true, award: a.kind, detail: a.detail }, `award-${a.kind}`);
    }
    if (next.managerNews && next.manager) {
      next.media = generateForCareer({ ...next, media: next.media },
        { kind: "manager-out", name: from.manager?.name ?? "The manager",
          incoming: next.manager.name, reason: next.managerNews }, "gaffer");
    }
    if (next.lastSeasonJudgement) {
      next.media = generateForCareer({ ...next, media: next.media },
        { kind: "season-end", position: leaguePosition(from),
          headline: next.lastSeasonJudgement.headline, detail: next.lastSeasonJudgement.detail }, "review");
    }
    // Team-mates and famous names retiring, and the boys worth watching
    // (lib/star/retirementNews.ts → media/detect/retirements.ts).
    next.media = generateForRollover({ ...next, media: next.media });
    setCareer(next);
    // The season awards were already shown, first of all (endSeason; card K3).
    continueAfterRollover(next);
  }, [continueAfterRollover, pushNews]);

  const handleSeasonAwardsContinue = useCallback(() => {
    if (!career) return;
    // "Your season", then the Ballon d'Or (handleReelDone). A save from before
    // K3 had already rolled over when it showed the awards: on to the new season.
    if (awardsBeforeRollover(career)) setPhase(leoUpdateOn("seasonReel") ? "season-reel" : "ballon-dor");
    else continueAfterRollover(career);
  }, [career, continueAfterRollover]);
  // What the awards screen shows before the rollover has written it (view only).
  const awardsCareer = useMemo(
    () => (phase === "season-awards" && career && awardsBeforeRollover(career) ? seasonReviewCareer(career) : career),
    [phase, career]);
  // What really comes after the Ballon d'Or, for its button.
  const afterBallonDor = useMemo<"window" | "move" | null>(() => {
    if (phase !== "ballon-dor" || !career) return null;
    const check = retirementCheck(career);
    if (check.mustRetire || check.finalSeasonNext) return null;
    const must = mustMove(career);
    if (must === "relegated") return "move";
    return withRecall(windowInterest(career, "summer", { step3Promoted: true }), loanRecallOffer(career), career).leagues.length > 0 ? "window"
      : must === "contract" ? "move" : null;
  }, [phase, career]);

  const openTransferWindowOrRoll = useCallback((from: CareerState, userWon: boolean) => {
    // Bottom four of National League North/South go down to Step 3, which
    // has no fixtures (Mikey, 2 Oct 2026), so finishing there forces a move.
    const must = mustMove(from);
    // The clubs interested in you (transferInterest.ts, 18 Oct 2026): your
    // season decides how high they come from. A loan that hit its number
    // brings the parent club in too.
    const interest = withRecall(windowInterest(from, "summer", { step3Promoted: true }), loanRecallOffer(from), from);
    // A contract that ran out, not renewed, forces one too, once no club is left in the window.
    if (must === "relegated" || (must === "contract" && interest.leagues.length === 0)) {
      const forced = forcedMoveOffers(from);
      if (forced.length > 0) {
        // A move you asked for and agreed still stands (transferRequest.ts).
        const agreed = requestOf(from).agreed;
        setTransferOffers(agreed ? [agreed, ...forced.filter(o => o.club !== agreed.club)] : forced);
        setPhase("relegation-move");
        return;
      }
    }
    // ── A loan that hit its number ──
    //
    // The parent club's interest is a real `TransferOffer` in the ordinary
    // summer window rather than a scripted teleport home: the existing
    // window and `acceptOffer` handle it with no change at all, and you can
    // still turn it down and stay where you are playing every week. Miss
    // the number and nothing arrives — see `loanRecallOffer` (youth.ts).
    if (interest.leagues.length > 0) {
      setPhase("season-transfer");
      return;
    }
    rollOverSeason(from, userWon);
  }, [rollOverSeason]);

  const handleBallonDorContinue = useCallback((userWon: boolean) => {
    if (!career) return;
    setWonBallonDor(userWon);
    // The last season is over: the career ends here, before anything about a
    // next season. One season before that, a warning comes first, before the
    // transfer window (Leo, 5 Oct 2026: "this is your final season before
    // retirement. End your career in the right way").
    const check = retirementCheck(career);
    if (check.mustRetire) {
      setPhase("retirement");
      return;
    }
    if (check.finalSeasonNext) {
      setPhase("final-season");
      return;
    }
    openTransferWindowOrRoll(career, userWon);
  }, [career, openTransferWindowOrRoll]);

  const handleRetire = useCallback((farewellRecord?: FarewellRecord) => {
    if (!career) return;
    // The farewell match (played or turned down) goes with the career into
    // the Hall: its own line on the overview, counted in nothing else.
    const leaving = farewellRecord ? { ...career, farewell: farewellRecord } : career;
    // The Ballon d'Or screen's verdict on this, the last season: retiring
    // skips the rollover that would otherwise count it (closeFinalSeason).
    const done = retire(leaving, wonBallonDor);
    done.media = generateForCareer(done, {
      kind: "retirement", goals: done.careerStats.goals,
      apps: done.careerStats.appearances, trophies: done.trophies.length,
    }, "retire");
    setCareer(done);
    // Straight into the Hall of Fame, not only when the save next runs: the
    // career is kept even if "New career" is pressed at once.
    addToHall(scopeRef.current, done);
    void syncHall(scopeRef.current);
    setFarewell(null);
    setFarewellStats(null);
    setPhase("legacy");
  }, [career, wonBallonDor]);

  /**
   * "Hang them up" on the final whistle: the farewell match first (Leo, 6 Oct
   * 2026: "Your farewell match. [Club] want to say goodbye."). Once per
   * career; if the sides can't be made, the career simply retires.
   */
  const handleHangThemUp = useCallback(() => {
    if (!career) return;
    if (career.farewell) { handleRetire(); return; }
    try {
      const sides = farewellSides(career, { calendarYears: leoUpdateOn("bugFixes") });
      setFarewell({ sides, career: farewellCareer(career, sides), fixture: farewellFixture(career, sides) });
      setFarewellStats(null);
      setPhase("farewell-invite");
    } catch (err) {
      console.error("The farewell match could not be set up:", err);
      handleRetire();
    }
  }, [career, handleRetire]);

  const handlePlayOn = useCallback(() => {
    if (!career) return;
    openTransferWindowOrRoll(career, wonBallonDor);
  }, [career, wonBallonDor, openTransferWindowOrRoll]);

  // A club picked, but not yet signed for — see handleChooseTransfer/
  // handleSigningDone below. `wasRelegationMove` is captured at the moment
  // of picking, not read off `phase` when signing actually completes: by
  // then `phase` is "transfer-signing", not "relegation-move", so reading it
  // fresh there would always read false and silently drop the forced-move
  // handling for a relegated player.
  const [pendingSignOffer, setPendingSignOffer] = useState<{ offer: TransferOffer; wasRelegationMove: boolean } | null>(null);

  // Choosing a club used to complete the move immediately — no contract, no
  // signature, nothing that looked like the moment your very first pro deal
  // got. Requested directly: a transfer should "do the exact same contract
  // thing" TrialReward's own signing step does. This just records which club
  // you picked and hands off to that same signing moment (TransferSigning,
  // built on TrialReward's exported SignaturePad/CongratulationsBanner); the
  // move itself only actually happens once you press Sign it — see
  // handleSigningDone.
  const handleChooseTransfer = useCallback((offer: TransferOffer) => {
    setPendingSignOffer({ offer, wasRelegationMove: phase === "relegation-move" });
    setPhase("transfer-signing");
  }, [phase]);

  // A refresh on the signing screen goes back to the list the club came
  // from, like a refresh in the talks does: the agreed deal is React state
  // only, so the talks are had again. Runs after the phase save above (same
  // commit, declared later), which has just removed the record for
  // "transfer-signing"; left removed, the reload landed on Home with the
  // season over and the window gone.
  useEffect(() => {
    if (!hydrated || phase !== "transfer-signing" || !pendingSignOffer || !leoUpdateOn("bugFixes")) return;
    saveStarPhase(pendingSignOffer.wasRelegationMove ? "relegation-move" : "season-transfer",
      slotScope(scopeRef.current, activeSlotRef.current), undefined, wonBallonDor);
  }, [hydrated, phase, pendingSignOffer, wonBallonDor]);

  const handleSigningDone = useCallback(() => {
    if (!career || !pendingSignOffer) return;
    const { offer, wasRelegationMove } = pendingSignOffer;
    // The summer window has happened: any deal from a transfer request is done with.
    const moved = clearAfterWindow(acceptOffer(career, offer));
    // A club from another division (a request, or a good season's extra
    // offer) is a signing, not a promotion: same banner rule as a forced move.
    const crossDivision = !!offer.division && offer.division !== divisionOf(career);
    // New club, new team-mates. Same best-effort rule as career creation: the
    // move completes immediately with the generated squad acceptOffer gives it,
    // and the real one lands a moment later.
    fetchRealSquad(offer.club).then((squad) => {
      setCareer(c => (c && c.player.club === offer.club ? { ...c, squad: ageOwnFetchedForCareer(c, offer.club, squad) } : c));
    });
    // Done deal, farewell and unveiling — three posts from one moment, and the
    // roster regenerates around the new club, so from here it is his fans
    // talking about you and your old rival who has stopped caring.
    moved.media = generateForCareer(moved,
      { kind: "transfer", from: career.player.club, to: offer.club, fee: offer.transferFee ?? offer.signingFee }, "transfer");
    // The card shows over next season: the new club's league, next season's age.
    pushNews(leoUpdateOn("bugFixes")
      ? signingNews(moved, offer.club, { division: offer.division ?? divisionOf(career), age: moved.player.age + 1 })
      : signingNews(moved, offer.club));
    setCareer(moved);
    setTransferOffers([]);
    setPendingSignOffer(null);
    // `justTransferred: true` — `moved.contract` is the new club's deal, not
    // one stayed on for the season; see advanceSeason's own doc on why this
    // has to be told rather than inferred from `moved` alone.
    rollOverSeason(moved, wonBallonDor, wasRelegationMove || crossDivision, true);
  }, [career, pendingSignOffer, wonBallonDor, rollOverSeason, pushNews]);

  const handleStayPut = useCallback(() => {
    if (!career) return;
    setTransferOffers([]);
    rollOverSeason(clearAfterWindow(career), wonBallonDor);
  }, [career, wonBallonDor, rollOverSeason]);

  // ── The transfer window (transferInterest.ts) ──
  // Only the summer window: no January moves for your player (18 Oct 2026,
  // "the only way you should be able to transfer is from the summer window").
  // A club picked on the window's list: talk terms (NegotiationScreen).
  const handleTransferNegotiate = useCallback((offer: TransferOffer) => {
    setTalkOffer(offer);
    setPhase("transfer-request-talk");
  }, []);

  // Testing tool only — see lib/star/devSkip.ts. Runs the fast-forward and
  // drops the result straight on the dashboard; a season boundary crossed
  // along the way is resolved silently by skipTo itself, so there is never a
  // ballon-dor/ladder/contract screen to route through here.
  const handleDevSkip = useCallback((target: SkipTarget) => {
    if (!career) return;
    const { career: after } = skipTo(career, target);
    setCareer(after);
    setActiveNav("home");
    setPhase("dashboard");
  }, [career]);

  const handleAddMoney = useCallback((amount: number) => {
    if (!career || amount <= 0) return;
    setCareer({ ...career, money: career.money + amount });
  }, [career]);
  // Settings → Dev: top up the Store's Coins for testing (lib/star/store/career.ts).
  const handleAddCoins = useCallback((amount: number) => {
    setCareer(c => (c ? addCoins(c, amount) : c));
  }, []);

  // ── Dev — Career shortcuts ──
  //
  // Requested directly: everything that would otherwise need real playtime
  // to reach (captaincy, reputation, fame, training gains, happiness, a club
  // move) gets a dev cheat, the same unguarded spirit as handleAddMoney
  // above. See DevCareerPanel.tsx.
  const handleSetCaptain = useCallback((captain: boolean) => {
    if (!career) return;
    setCareer({ ...career, captain });
  }, [career]);

  const handleSetReputation = useCallback((delta: number) => {
    if (!career) return;
    setCareer({ ...career, reputation: Math.max(0, Math.min(100, delta >= 100 ? 100 : career.reputation + delta)) });
  }, [career]);

  const handleSetFame = useCallback((delta: number) => {
    if (!career) return;
    // Fame is capped at 100 (fame.ts), so "Max" is 100, not the old uncapped 100,000.
    setCareer({ ...career, fame: Math.max(0, Math.min(100, delta >= 100 ? 100 : career.fame + delta)) });
  }, [career]);

  const handleMaxSkills = useCallback(() => {
    if (!career) return;
    setCareer({
      ...career,
      skills: { pace: 99, power: 99, technique: 99, vision: 99, freeKick: 99, aerial: 99 },
    });
  }, [career]);

  // Dev: open every training level (one star on each) so any of the 90 can
  // be played without climbing to it. Keeps any better stars already won.
  const handleUnlockTraining = useCallback(() => {
    if (!career) return;
    const keys: (keyof Skills)[] = ["pace", "power", "technique", "vision", "freeKick"];
    const trainingStars = { ...(career.trainingStars ?? {}) };
    for (const k of keys) trainingStars[k] = starsOf(career, k).map(s => Math.max(1, s));
    setCareer({ ...career, trainingStars });
  }, [career]);

  const handleSetHappiness = useCallback((delta: number) => {
    if (!career) return;
    setCareer({ ...career, happiness: Math.max(0, Math.min(100, delta >= 100 ? 100 : career.happiness + delta)) });
  }, [career]);

  const handleSwitchClub = useCallback((club: string) => {
    if (!career) return;
    setCareer(attachClub(career, club, career.league.map(t => t.name), career.division ?? "premier"));
  }, [career]);
  // Dev — Squad: move to ANY English club, add/remove/pin players
  // (lib/star/devTeam.ts). The generated stand-in squad attachClub builds is
  // replaced by the club's real one as soon as it arrives; pinned men stay.
  const handleMoveToClub = useCallback((division: CareerDivision, club: string) => {
    if (!career) return;
    const kept = (career.squad ?? []).filter(p => p.devStart);
    const moved = moveToClub(career, division, club);
    if (!moved) return;
    setCareer({ ...moved, squad: [...moved.squad, ...kept] });
    fetchRealSquad(club).then(real => {
      setCareer(c => {
        if (!c || c.player.club !== club) return c;
        const ids = new Set(real.map(p => p.sofifaId).filter(Boolean));
        return { ...c, squad: [...ageOwnFetchedForCareer(c, club, real), ...(c.squad ?? []).filter(p => p.devStart && !(p.sofifaId && ids.has(p.sofifaId)))] };
      });
    });
  }, [career]);
  const handleDevAddPlayer = useCallback((hit: PlayerSearchHit, start: boolean) => {
    setCareer(c => (c ? addToSquad(c, squadPlayerFromHit(hit), start) : c));
  }, []);
  const handleDevRemovePlayer = useCallback((id: string) => {
    setCareer(c => (c ? removeFromSquad(c, id) : c));
  }, []);
  const handleDevSetStart = useCallback((id: string, start: boolean) => {
    setCareer(c => (c ? setDevStart(c, id, start) : c));
  }, []);
  // Tester access (5 Oct 2026): any cheat above marks the save "Tester save".
  const markGod = () => setCareer(c => markGodMode(c));

  /**
   * "Refresh Player Photos" (SettingsScreen) — a user-triggered version of
   * the same background refresh already run on load (see the mount effect's
   * shouldUpgradeSquad/shouldUpgradeLeagueSquads/shouldUpgradeExternalSquads
   * block), minus the staleness gate: those only fire while a squad still
   * reads as too thin or too image-sparse to trust, so a save that already
   * cleared that bar once never rechecks, and a photo added to the database
   * afterward never arrives on its own. Requested directly, from a real
   * report that an old save's faces are mostly blank next to a new save's
   * almost-complete set. Merges via the exact same functions the automatic
   * path uses (mergeSquadStats / mergeLeagueSquadStats), so this season's
   * goals and assists are exactly as untouched as a normal background
   * refresh already leaves them.
   */
  const handleRefreshPhotos = useCallback(async () => {
    if (!career) return;
    const clubs = career.league.map(t => t.name);
    const [freshSquad, freshLeague, freshExternal] = await Promise.all([
      fetchRealSquad(career.player.club),
      fetchLeagueSquads(clubs),
      fetchLeagueSquads(externalClubsFor(clubs)),
    ]);
    setCareer(c => {
      if (!c) return c;
      // Photos only: a refresh must never undo a transfer, a grown rating or
      // a signing (see refreshLeagueSquadPhotos). A failed fetch changes nothing.
      const dissolved = (club: string) => !!c.ownedClubs?.[club]?.dissolvedInto;
      const squad = shouldUpgradeSquad(c.squad ?? [])
        ? (squadAfterFetch(c.squad ?? [], ageOwnFetchedForCareer(c, c.player.club, freshSquad)) ?? (c.squad ?? []))
        : refreshSquadPhotos(freshSquad, c.squad ?? []);
      const leagueSquads = isRealFetch(freshLeague) ? refreshLeagueSquadPhotos(c.leagueSquads ?? [], ageFetchedForCareer(c, freshLeague), dissolved) : (c.leagueSquads ?? []);
      const externalSquads = isRealFetch(freshExternal) ? refreshLeagueSquadPhotos(c.externalSquads ?? [], ageFetchedForCareer(c, freshExternal), dissolved) : (c.externalSquads ?? []);
      return { ...c, squad, leagueSquads, externalSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, divisionOf(c)) };
    });
  }, [career]);

  /**
   * Every piece of UI state that belongs to WHICHEVER career happens to be
   * on screen right now, reset back to how it looks on a fresh page load —
   * used whenever the save actually on screen is about to change, so a save
   * that replaces the one just showing can never inherit a stray press
   * question, vote, or in-flight transfer offer that was really about the
   * career being left behind.
   *
   * `career`, `phase` and `cloudLoading` are NOT reset here — whatever calls
   * this sets all three itself, to the values the save actually being
   * loaded calls for; clearing them here first would just be an extra
   * render on the way to the same place.
   */
  const resetTransientState = useCallback(() => {
    setActiveNav(null);
    setTrainingTab("training");
    setTrainingSkill(null);
    setTrainingLevel(null);
    setLastMatchStats(null);
    setCurrentDilemma(null);
    setContractOfferReason(null);
    setInvestmentsEntry(null);
    setUnlockedAchievements([]);
    setOffMatchAch(null); setMatchToasts([]); // the other career's pop-ups are not this one's
    setEarnPops([]);
    prevCareerRef.current = null;
    setRatingChange(null);
    setRelationshipGameKind(null);
    setPendingVote(null);
    setTransferOffers([]);
    setPressQuestion(null);
    setWonBallonDor(false);
    setPlayedFixture(null);
    setPendingDraw(null);
    setPotmWin(null);
    setShowTeams(false);
    setWatchingReplay(null);
    setPendingSignOffer(null);
  }, []);

  /**
   * Loads whichever save is at `slot` into every piece of state a career
   * actually needs — the same local-vs-cloud reconciliation the game has
   * always done for the one save an account used to have (see
   * loadCareerFromCloud's own doc on why cloud is never simply preferred
   * outright), now reusable for switching between several: every background
   * squad/media fetch an existing career might still be missing still runs,
   * and a resumable phase (the Ballon d'Or, a pending contract, …) is still
   * resumed rather than always landing back on the dashboard.
   *
   * This is ALSO where a brand new, never-played slot ends up: nothing is
   * found, `career` is left null, and `phase === "profile-setup" || !career`
   * (the render section below) is exactly what a first-ever install of the
   * game has always shown for that.
   *
   * The empty dependency array is deliberate and safe: every setter React
   * hands back is stable across renders, `resetTransientState` above is its
   * own stable useCallback, and everything else this closes over
   * (fetchRealSquad, externalClubsFor, …) is a plain imported function, not
   * component state — so this itself never needs to be recreated.
   */
  // `chosen`: the copy the player picked on ClashAtLoad — load exactly
  // that, without asking the cloud again.
  // Returns "clash" when nothing was loaded yet (see loadCareerIntoState below).
  const loadCareerAndDecidePhase = useCallback(async (slot: number, chosen?: CareerState): Promise<"clash" | void> => {
    setCloudLoading(true);
    resetTransientState();
    const scope = slotScope(scopeRef.current, slot);
    // Which copy — this device's or the cloud's — is lib/star/saveClash.ts's
    // call now (it used to be "whichever was written later"). When both have
    // progress the other lacks, nothing loads until the player picks one.
    let saved: CareerState | null;
    if (chosen) {
      saved = chosen;
    } else {
      const outcome = await reconcileCareerLoad(scopeRef.current, slot);
      if (outcome.kind === "clash") {
        setCareer(null);
        setSaveClash(outcome.clash);
        setCloudLoading(false);
        return "clash";
      }
      saved = outcome.career;
    }
    setCloudLoading(false);
    // The admins' test career (lib/star/testCareer.ts): made on first open, everything re-opened on every load.
    if (slot === TEST_SLOT) { saved = everythingUnlocked(saved ?? newTestCareer()); saveCareer(saved, scope); }
    setCareer(saved ?? null);
    if (!saved) { setPhase("profile-setup"); return; }

    // ── One shared set of team sheets, not whichever this device happens
    // to have cached ── see lib/star/lineupStore.ts. Fired the same way the
    // squad fetches below are: in the background, not blocking anything —
    // by the time a team sheet is actually drawn this has almost always
    // already landed.
    fetchSharedLineups();

    // ── An existing career gets the real dressing room too ──
    //
    // Careers created before the roster fetch have a generated squad — or, if
    // they predate squads entirely, one backfilled on load. Either way the names
    // are invented, and the club they play for is a real club whose real squad
    // is one request away. See shouldUpgradeSquad for what the rule is and what
    // it used to be.
    // ── A career with no club yet has no club data to fetch ──
    //
    // `makeIdentity` (careerFlow.ts) gives a real, saveable career to
    // somebody nobody has signed: no league, no fixtures, an empty squad.
    // Every fetch below keys off a club name or a division's team list, so
    // for that career they would ask the server for the squad of "" and the
    // division made of no clubs — three pointless round trips whose empty
    // answers then look exactly like a failed fetch. It gets its phase
    // resumed like any other career; it just has nothing to load.
    if (!hasClub(saved)) {
      // ── Count the resume FIRST ──
      //
      // This is the anti-cheat three separate comments promised and nothing
      // delivered. `noteReload` had no caller anywhere outside its own tests,
      // so `reloads` was zero for every career that has ever existed.
      //
      // The first attempt at wiring it up put the call AFTER the resumable-
      // phase check below — and a playtest caught that it still never fired,
      // because "trial-stages" is itself resumable, so every ordinary reload
      // mid-trial took the early return and walked straight past it. A fix
      // that reads correctly and never executes is worse than no fix; this
      // now happens before anything can return.
      //
      // Re-opening is still never blocked. It just quietly costs.
      // `noteReload` returns the SAME trial object when the load interrupted
      // nothing and so was not charged for. Building `{ ...saved, ... }`
      // unconditionally threw that away — the object identity differed every
      // time, so `resumed !== saved` was always true and the career was
      // re-saved on every load, including the ones that cost nothing. Compare
      // the trial, which is the thing that can actually have changed.
      const nextTrial = saved.trial && !trialComplete(saved.trial)
        ? noteReload(saved.trial)
        : saved.trial;
      const resumed = nextTrial === saved.trial ? saved : { ...saved, trial: nextTrial };
      if (resumed !== saved) setCareer(resumed);

      const pendingNoClub = loadStarPhase(scope);
      if (pendingNoClub) { setPhase(pendingNoClub.phase); return; }
      // A real, saved career that nobody has signed — mid-trial, or a free
      // agent. It belongs on its own shell, never on the club dashboard and
      // never back at Profile Setup, which would look like losing the save.
      setPhase(clublessPhaseFor(resumed));
      return;
    }

    if (shouldUpgradeSquad(saved.squad ?? [])) {
      fetchRealSquad(saved.player.club).then((real) => {
        setCareer(c => {
          if (!c || c.player.club !== saved.player.club || !shouldUpgradeSquad(c.squad ?? [])) return c;
          // Never throw away the season's team-mate goals (squadAfterFetch).
          const squad = squadAfterFetch(c.squad ?? [], ageOwnFetchedForCareer(c, saved.player.club, real));
          return squad ? { ...c, squad } : c;
        });
      });
    }

    // ── …and so does the rest of the division ──
    //
    // An existing career has no league squads at all, so its Golden Boot is
    // still the old invented race. Fetched once, in the background, and only
    // when there is nothing there — a division that has been scoring all season
    // must not be wiped back to nought by a page refresh.
    if (!(saved.leagueSquads ?? []).length) {
      fetchLeagueSquads(saved.league.map(t => t.name)).then((leagueSquads) => {
        setCareer(c => (c && !(c.leagueSquads ?? []).length
          ? { ...c, leagueSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, divisionOf(c)) } : c));
      });
    } else {
      // ── The rest of the division, refetched on every load ──
      //
      // The save only keeps what this career did to these squads (see
      // lib/star/squadSaveCodec.ts) — photos, flags and attributes come back
      // from this fetch. `hydrateSquads` only ever fills a field a player is
      // missing, so this season's goals and anything the career changed stay
      // exactly as saved.
      //
      // A division fetched before faces and flags existed is still merged the
      // old way — judged AFTER filling in, and only when the fetch actually
      // reached the database: judged before, a thin save (no flags yet) would
      // look pre-flags and a failed fetch would merge invented players over
      // the real division.
      fetchLeagueSquads(saved.league.map(t => t.name)).then((fresh) => {
        setCareer(c => {
          if (!c || !(c.leagueSquads ?? []).length) return c;
          const filled = relabelOutOfPosition(hydrateSquads(c.leagueSquads ?? []));
          if (isRealFetch(fresh) && shouldUpgradeLeagueSquads(filled)) {
            const leagueSquads = mergeLeagueSquadStats(ageFetchedForCareer(c, fresh), filled);
            return { ...c, leagueSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, divisionOf(c)) };
          }
          // Closed before the download arrived: clubs still on stand-ins get their real players now.
          const real = isRealFetch(fresh) ? ageFetchedForCareer(c, fresh).filter(s => s.players.some(p => !p.id.startsWith("gen:")) && filled.some(f => f.club === s.club && isStandIn(f))) : [];
          if (real.length) return swapInSquads({ ...c, leagueSquads: filled }, real);
          return filled === c.leagueSquads ? c : { ...c, leagueSquads: filled };
        });
      });
    }

    // ── …and the wider world ──
    if (!(saved.externalSquads ?? []).length) {
      fetchLeagueSquads(externalClubsFor(saved.league.map(t => t.name))).then((externalSquads) => {
        setCareer(c => (c && !(c.externalSquads ?? []).length ? { ...c, externalSquads } : c));
      });
    } else {
      // Refetched on every load, like the division above: the save keeps only
      // what the career changed, and this fills the rest back in. Clubs the
      // save is missing or only has invented players for are brought up to
      // date by reconcileExternalSquads — which, unlike the plain merge that
      // used to run here on (as it turned out) every single load, never
      // throws away a transfer, a grown rating or a signing at a club you own.
      fetchLeagueSquads(externalClubsFor(saved.league.map(t => t.name))).then((fresh) => {
        setCareer(c => {
          if (!c || !(c.externalSquads ?? []).length) return c;
          const externalSquads = reconcileExternalSquads(
            relabelOutOfPosition(hydrateSquads(c.externalSquads ?? [])), ageFetchedForCareer(c, fresh),
            club => !!c.ownedClubs?.[club]?.dissolvedInto,
          );
          return { ...c, externalSquads };
        });
      });
    }

    // A finished career has one screen and no way back into the season.
    if (saved.retired) { setPhase("legacy"); return; }

    // Resume a phase the career cannot get out of on its own. Reloading used to
    // always land on the dashboard, which at the end of a season meant no
    // fixture left to play and no way to reach the Ballon d'Or — the career was
    // stuck there for good.
    const pending = loadStarPhase(scope);
    const seasonOver = saved.fixtures.every((f) => f.played);
    if (pending?.phase === "season-reel" && seasonOver && leoUpdateOn("seasonReel")) {
      setActiveNav(null);
      setPhase("season-reel");
      return;
    }
    if (pending?.phase === "ballon-dor" && seasonOver) {
      setPhase("ballon-dor");
      return;
    }
    if (pending?.phase === "season-awards" && saved.lastSeasonAwardStats && (leoUpdateOn("awardsNight") || leoUpdateOn("bugFixes"))) {
      setActiveNav(null);
      setPhase("season-awards");
      return;
    }
    if (pending?.phase === "contract-renewal") {
      setContractOfferReason(pending.offerReason === "form" && behindPay(saved) ? "league" : pending.offerReason ?? null);
      setPhase("contract-renewal");
      return;
    }
    if (pending?.phase === "retirement" && retirementCheck(saved).mustRetire && seasonOver) {
      setWonBallonDor(!!pending.wonBallonDor);
      setPhase("retirement");
      return;
    }
    if (pending?.phase === "final-season" && retirementCheck(saved).finalSeasonNext && seasonOver) {
      setWonBallonDor(!!pending.wonBallonDor);
      setPhase("final-season");
      return;
    }
    // A save from before the five-stage trial existed, caught mid-penalty.
    // "trial" was one penalty taken until it went in, on a screen that is
    // gone; the opening is TrialSequence now. Nothing is lost by moving them
    // across — that screen held no state of its own, which is exactly why it
    // was safe to resume into in the first place.
    if (pending?.phase === "trial" && !saved.clubAppearances) {
      setPhase("trial-stages");
      return;
    }
    if (pending?.phase === "relegation-move") {
      // The one transfer screen you cannot walk away from — see RESUMABLE in
      // storage.ts. Regenerated on the same terms as the window below it:
      // the seed is the season and your fame, neither of which has moved, so
      // these are the same clubs that were on screen when the page reloaded.
      const offers = forcedMoveOffers(saved);
      if (offers.length > 0) {
        setWonBallonDor(!!pending.wonBallonDor);
        setTransferOffers(offers);
        setPhase("relegation-move");
        return;
      }
    }
    if (pending?.phase === "season-transfer") {
      // Rebuilt rather than stored: the list is seeded by season and window,
      // so it is the same clubs that were on screen (minus any that walked
      // away, which the save remembers).
      setWonBallonDor(!!pending.wonBallonDor);
      setPhase("season-transfer");
      return;
    }
    setPhase("dashboard");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * The phase save (the effect that calls saveStarPhase) stays shut while a
   * save is being loaded, and opens only once the load has DECIDED the phase.
   * Opened any earlier, it wrote the phase on screen before the load
   * ("profile-setup" at start-up; the old save's phase on a slot switch)
   * into the slot being loaded, which REMOVES the resumable phase a refresh
   * must return to. A save clash keeps it shut until the player picks a copy
   * (the pick loads again, and opens it).
   */
  const loadCareerIntoState = useCallback(async (slot: number, chosen?: CareerState) => {
    // Switch off (Leo's update, bug fixes): the old way, hydrated untouched.
    if (!leoUpdateOn("bugFixes")) { await loadCareerAndDecidePhase(slot, chosen); return; }
    setHydrated(false);
    const outcome = await loadCareerAndDecidePhase(slot, chosen);
    if (outcome !== "clash") setHydrated(true);
  }, [loadCareerAndDecidePhase]);

  // Sends whatever the OUTGOING save has right now to the cloud immediately,
  // rather than trusting the cloud-save effect's 3 s debounce to still be
  // running by the time it would have fired. That debounce is fine to just
  // let expire everywhere else; switching away is the one moment guaranteed
  // to leave it no chance to.
  const flushCloudSave = useCallback(() => {
    pendingCloudSave.current = null;
    if (cloudSaveTimer.current) {
      clearTimeout(cloudSaveTimer.current);
      cloudSaveTimer.current = null;
    }
    if (career) saveCareerToCloud(career, activeSlotRef.current, { scope: slotScope(scopeRef.current, activeSlotRef.current) });
  }, [career]);

  /** Switch which save is on screen — see CareersPage. */
  /**
   * A retired career goes in the Hall of Fame before anything deletes or
   * replaces its slot. Usually it is there already (saveCareer puts it in);
   * this is the one place that checks. If this device will not store it,
   * the player is asked before the career is lost.
   */
  const keepRetiredThen = useCallback((slot: number, go: () => void) => {
    const c = slot === activeSlotRef.current && career ? career : peekSlotCareer(scopeRef.current, slot);
    if (!c?.retired || addToHall(scopeRef.current, c).ok) {
      if (c?.retired) void syncHall(scopeRef.current);
      go();
      return;
    }
    void askConfirm("This device is full, so this career could not go in the Hall of Fame. Delete it anyway?", "Delete").then(ok => { if (ok) go(); });
  }, [career]);

  const handleSwitchSave = useCallback((slot: number) => {
    // The save in play is already open. Nothing in play (it would not load at start-up): "Open" loads it.
    if (slot === activeSlotRef.current && career) return;
    flushCloudSave();
    setActiveSlot(slot);
    loadCareerIntoState(slot);
  }, [career, flushCloudSave, setActiveSlot, loadCareerIntoState]);

  /** The career on screen is being deleted: its waiting upload goes with it, or it would come back a minute later. */
  const dropWaitingUpload = useCallback(() => {
    pendingCloudSave.current = null;
    if (cloudSaveTimer.current) { clearTimeout(cloudSaveTimer.current); cloudSaveTimer.current = null; }
    latestCareerRef.current = null;
  }, []);

  /**
   * Start a brand new career in an EMPTY slot — every other save, including
   * the one just left, is completely untouched. See CareersPage in
   * Settings; a full, destructive restart of the CURRENT slot is
   * handleFullReset, just below.
   */
  const handleStartNewInSlot = useCallback((slot: number) => {
    // A retired career in this slot is kept in the Hall of Fame first.
    keepRetiredThen(slot, () => {
      flushCloudSave();
      setActiveSlot(slot);
      resetTransientState();
      setCareer(null);
      setCloudLoading(false);
      setPhase("profile-setup");
    });
  }, [flushCloudSave, setActiveSlot, resetTransientState, keepRetiredThen]);

  /**
   * Delete one save outright. Deleting the active slot leaves it empty and
   * open on Profile Setup, exactly like handleFullReset just below;
   * deleting any other slot simply removes it from the list. See
   * CareersPage.
   */
  // No browser confirm() box: it throws the player out of full screen
  // (Mikey, 28 Sep 2026). The Delete buttons ask "Sure?" on the screen
  // themselves before calling this.
  const handleDeleteSave = useCallback((slot: number) => {
    // A retired career is kept in the Hall of Fame before its slot goes.
    keepRetiredThen(slot, () => {
      // Kept as a backup first (Settings → Saves → Backups), never just lost.
      const gone = slot === activeSlotRef.current && career ? career : peekSlotCareer(scopeRef.current, slot);
      keepCopyThen(scopeRef.current, slot, gone, () => {
      clearCareer(slotScope(scopeRef.current, slot));
      clearCareerFromCloud(slot, scopeRef.current);
      if (slot === activeSlotRef.current) {
        dropWaitingUpload();
        resetTransientState();
        setCareer(null);
        setPhase("profile-setup");
      } else {
        // Nothing about the screen actually on show just changed — bump a
        // counter that IS state purely so the Saves list (which reads
        // listSaveSlots fresh on every render, not from a cache) re-renders
        // to show this slot empty.
        bumpSaves(v => v + 1);
      }
      });
    });
  }, [career, resetTransientState, keepRetiredThen, dropWaitingUpload]);

  /**
   * Settings → Saves → Backups restored a backup into `slot` (storage.ts
   * restoreCareerBackup has already written it, and sent it online). The
   * old career's waiting upload is dropped: it is a backup now. The save
   * being played is swapped at once; once the Backups page shuts it is
   * loaded properly, which decides its screen.
   */
  const handleRestoredSave = useCallback((slot: number, restored: CareerState, closed: boolean) => {
    if (slot !== activeSlotRef.current) { bumpSaves(v => v + 1); return; }
    pendingCloudSave.current = null;
    if (cloudSaveTimer.current) { clearTimeout(cloudSaveTimer.current); cloudSaveTimer.current = null; }
    latestCareerRef.current = null;
    if (closed) void loadCareerIntoState(slot, restored);
    else setCareer(restored);
  }, [loadCareerIntoState]);

  /**
   * "Move my saves" just wrote saves from a pasted code (MoveSavesPanel —
   * Safari and an iPhone Home Screen app keep separate saves). The career on
   * screen may be one of the slots just replaced, so nothing of it may be
   * saved again: its pending upload is dropped, not flushed. Then the chosen
   * save opens fresh, through the same load as switching saves.
   */
  const handleImportedSaves = useCallback((slot: number) => {
    pendingCloudSave.current = null;
    if (cloudSaveTimer.current) { clearTimeout(cloudSaveTimer.current); cloudSaveTimer.current = null; }
    latestCareerRef.current = null;
    setOffMatchAch(null); // the other career's pop-ups are not this one's
    setGlobalSettings(false);
    setActiveSlot(slot);
    void loadCareerIntoState(slot);
  }, [setActiveSlot, loadCareerIntoState]);

  // ── The title screen's choices ── each one is an existing handler; the
  // title only decides where to go.
  const handleTitleNewGame = useCallback((slot: number) => {
    setTitleOpen(false);
    if (slot === activeSlotRef.current && !career) { setPhase("profile-setup"); return; }
    handleStartNewInSlot(slot);
  }, [career, handleStartNewInSlot]);
  /** Main menu → New career with every save in use (card E3): a copy is kept first; no copy = false, nothing touched. */
  const handleReplaceSave = useCallback(async (slot: number, wanted: () => boolean = () => true): Promise<boolean> => {
    const scope = scopeRef.current;
    const old = slot === activeSlotRef.current && career ? career : peekSlotCareer(scope, slot);
    if (!(await copyBeforeReplace(old, copyWays(scope, slot))) || !wanted()) return false; // the list was closed meanwhile: only a copy was made
    if (old?.retired && addToHall(scope, old).ok) void syncHall(scope);
    clearCareer(slotScope(scope, slot));
    if (!listSaveSlots(scope).find((s) => s.slot === slot)?.empty) return false; // it would not open, and could not be moved to Backups
    clearCareerFromCloud(slot, scopeRef.current);
    if (slot !== activeSlotRef.current) { setTitleOpen(false); handleStartNewInSlot(slot); return true; }
    // the career on screen: its waiting upload is dropped, never sent after its slot was cleared
    dropWaitingUpload();
    resetTransientState();
    setCareer(null);
    setPhase("profile-setup");
    setTitleOpen(false);
    return true;
  }, [career, handleStartNewInSlot, resetTransientState, dropWaitingUpload]);
  /** A save picked on the main menu is loading: the menu stays up under the wait (card B5). */
  const loadFromMenu = useRef(false);
  const handleTitleLoad = useCallback((slot: number) => {
    setTitleOpen(false);
    if (slot !== activeSlotRef.current) { loadFromMenu.current = true; handleSwitchSave(slot); return; }
    // The save you were last in: another device may have saved a newer version
    // since this page loaded. Ask the cloud, and load again only if it has.
    if (PACKED_APP && !appBackupOn()) return;
    void cloudIsAheadOfDevice(scopeRef.current, slot).then((ahead) => { if (ahead) void loadCareerIntoState(slot); });
  }, [handleSwitchSave, loadCareerIntoState]);
  // Early download (Harry, 6 Oct 2026: "let's try early download for 3d
  // stuff"): while Home is open, fetch the garden and shop files when the
  // page is idle, so their loading cover is short. Skipped on Save-Data / 2G.
  // Load by unlock (lag plan item C, 28 Nov 2026): only the places this career can enter now,
  // plus the single next one it is likely to get (lib/star/places/placeList.ts). A save with
  // everything open fetches all four, as before; "home" also unpacks the shared people once.
  const preloadKey = homePreloadList(career).join(",");
  useEffect(() => {
    if (phase !== "dashboard") return;
    for (const p of preloadKey.split(",")) if (p) preloadScene(p as PreloadPlace);
  }, [phase, preloadKey]);
  const handleExitToTitle = useCallback(() => {
    if (settingsFromTitle) {
      setPhase(settingsFromTitle);
      setSettingsFromTitle(null);
    } else if (career && !hasClub(career)) {
      setPhase(clublessPhaseFor(career));
    } else if (underSettings(navStack.current, phaseNow.current) === "transfer-request-talk" && goBackRemembered()) {
      // Main menu from Settings in the summer talks: Continue is the talks again, not Home (K20).
    } else {
      setActiveNav("home");
      setPhase("dashboard");
    }
    setTitleOpen(true);
  }, [settingsFromTitle, career, goBackRemembered]);

  const handleFullReset = useCallback(() => {
    // Kept as a backup first (Settings → Saves → Backups), never just lost.
    const slot = activeSlotRef.current;
    const reset = () => keepCopyThen(scopeRef.current, slot, career, () => {
      clearCareer(slotScope(scopeRef.current, slot));
      clearCareerFromCloud(slot, scopeRef.current);
      if (slot !== activeSlotRef.current) { bumpSaves(v => v + 1); return; }
      dropWaitingUpload();
      resetTransientState();
      setCareer(null);
      setPhase("profile-setup");
    });
    // In-app, not confirm(): a browser box throws the player out of full screen.
    // A retired career is kept in the Hall of Fame, so nothing is lost.
    if (career?.retired) keepRetiredThen(activeSlotRef.current, reset);
    else void askConfirm("Delete this career and start over?", "Delete").then(ok => { if (ok) reset(); });
  }, [career, resetTransientState, keepRetiredThen, dropWaitingUpload]);

  // Shop buys
  const handleBuyKib = useCallback((can: KibCan) => {
    const price = kibCanPrice(can, career?.contract.wage ?? 0);
    if (!career || career.money < price) return;
    setCareer({
      ...career,
      money: career.money - price,
      kibCans: { ...career.kibCans, [can.id]: career.kibCans[can.id] + 1 },
    });
  }, [career]);

  const handleUseCan = useCallback((id: "basic" | "premium" | "elite") => {
    if (!career || career.kibCans[id] === 0) return;
    const can = KIB_CANS.find((c) => c.id === id)!;
    // A boot-ability can does nothing if that ability is already waiting.
    if (can.effect && career.kibAbility?.[can.effect]) return;
    // …and an energy can does nothing at full energy (v0.15 item 28).
    if (!can.effect && career.energy >= 100) return;
    // Premium and Elite give their ability AND some energy (P5, 1 Oct 2026).
    sfx("can-open");
    setCareer({
      ...career,
      kibCans: { ...career.kibCans, [id]: career.kibCans[id] - 1 },
      ...(can.effect ? { kibAbility: { ...career.kibAbility, [can.effect]: true } } : {}),
      energy: Math.min(100, career.energy + can.restore),
    });
  }, [career]);

  /** Buy one energy can and drink it at once (the not-in-the-squad card). */
  const handleBuyAndUseCan = useCallback((can: KibCan) => {
    const price = kibCanPrice(can, career?.contract.wage ?? 0);
    if (!career || career.money < price || can.effect || career.energy >= 100) return;
    sfx("can-open");
    setCareer({ ...career, money: career.money - price, energy: Math.min(100, career.energy + can.restore) });
  }, [career]);

  const handleBuyBoot = useCallback((boot: Boot) => {
    if (!career || career.money < boot.price) return;
    // Buying the SAME pair you're already wearing stacks the matches left
    // rather than overwriting them — requested directly, with the exact
    // arithmetic: 3 left, buy two more pairs, one match played, one more
    // pair bought = 3 - 1 + 3 + 3 + 3 = 11. A DIFFERENT boot still replaces
    // outright; switching boots mid-career was always meant to give up
    // whatever was left on the old pair, and stacking only makes sense for
    // more of the exact same thing.
    const stacking = career.currentBoot.id === boot.id;
    setCareer({
      ...career,
      money: career.money - boot.price,
      currentBoot: stacking
        ? { ...boot, matches: career.currentBoot.matches + boot.matches }
        : { ...boot },
    });
  }, [career]);

  const handleBuyItem = useCallback((item: OwnedItem) => {
    // You can own each item once — but a WORN-OUT one can be bought again,
    // which replaces it (fame.ts). Owning it raises fame through fameOf(),
    // not by adding to earned fame, so it disappears again if it breaks.
    // One of each (Harry, 28 Nov 2026): the shop sells one of each thing. A
    // career from before may own a cheaper level of the old list: the new one
    // replaces it. Something as good or better blocks the sale (ownsAsGood).
    // (A Star Pass prize of the same kind counts as yours, and stays beside what you buy: mineOf, afterBuying.)
    const base = item.baseId ?? item.id;
    if (!career || career.money < item.price) return;
    if (ownsAsGood(mineOf(career.ownedItems, base), item)) return;
    const bought: CareerState = {
      ...career,
      money: career.money - item.price,
      ownedItems: afterBuying(career.ownedItems, freshItem(item)),
      happiness: Math.min(100, career.happiness + Math.floor(item.lifestyleValue / 3)),
    };
    // Unlock chain: buying the phone opens the Phone button, and takes you
    // straight back Home to see it (Harry, 1 Oct 2026, P38).
    // The story order: the cracked phone is open already; your own adds apps.
    if (base === "phone" && isStory(career)) {
      setCareer(recordPhoneBought(bought));
      setChainPop({ label: "Your own phone", unlocked: "Kickabout and Your house are on it" });
      return;
    }
    if (base === "phone" && !isOpen(career, "phone")) {
      setCareer(recordPhoneBought(bought));
      setChainPop({ label: "Buy a phone", unlocked: "Phone and App Store unlocked", phone: true });
      setHomePage(1);
      setActiveNav("home");
      setPhase("dashboard");
      return;
    }
    setCareer(bought);
  }, [career]);

  // ── Sponsors (lib/star/sponsorDeals.ts) ──
  const [sponsorNote, setSponsorNote] = useState<string | null>(null);
  const [sponsorNegId, setSponsorNegId] = useState<string | null>(null);
  const noteSponsor = (msg: string) => { setSponsorNote(msg); setTimeout(() => setSponsorNote(null), 4000); };
  const sponsorActions = {
    onAdvert: (id: string) => {
      if (!career || !canAct(career)) { noteSponsor("No days left this week."); return; }
      setAdvertDealId(id); setPhase("advert-shoot");
    },
    advertDone: !!career && gamePlayedThisWeek(career.relGamesPlayed, career.season, career.week, "advert"),
    onSign: (id: string) => {
      if (!career) return;
      const r = signOffer(career, id);
      if (r.ok) { setCareer(r.career); noteSponsor(r.message); } else noteSponsor(r.reason);
    },
    onDecline: (id: string) => { if (career) setCareer(declineOffer(career, id)); },
    onNegotiate: (id: string) => { setSponsorNegId(id); setPhase("sponsor-negotiation"); },
    onAskLonger: (id: string) => {
      if (!career) return;
      const r = askLonger(career, id, Math.random());
      setCareer(r.career); noteSponsor(r.yes ? "They agreed: one more season." : "They said no to a longer deal.");
    },
    onAskEasier: (id: string) => {
      if (!career) return;
      const r = askEasier(career, id, Math.random());
      setCareer(r.career); noteSponsor(r.yes ? "They agreed: easier targets." : "They said no to easier targets.");
    },
    onCounter: (id: string) => {
      if (!career) return;
      const r = counterPoach(career, id, Math.random());
      setCareer(r.career); noteSponsor(r.matched ? "Your sponsor matched the offer." : "Your sponsor would not match it.");
    },
    onWalkAway: (id: string) => {
      if (!career) return;
      const r = walkAway(career, id);
      if (r.ok) { setCareer(r.career); noteSponsor(r.message); } else noteSponsor(r.reason);
    },
  };

  const handleBuyHorse = useCallback((horse: Horse, price: number) => {
    if (!career || career.money < price || career.horse) return;
    setCareer({ ...career, money: career.money - price, horse });
  }, [career]);

  const handleHorseRace = useCallback((finish: number, prize: number, energyCost: number) => {
    if (!career || !career.horse) return;
    setCareer(addGardenXp({
      ...career,
      money: career.money + prize,
      horse: {
        ...career.horse,
        energy: Math.max(0, career.horse.energy - energyCost),
        racesRun: career.horse.racesRun + 1,
        racesWon: career.horse.racesWon + (finish === 1 ? 1 : 0),
        earnings: career.horse.earnings + prize,
      },
    }, { kind: "horseRace" })); // garden XP: a horse race run (lib/star/gardenLevels.ts)
  }, [career]);

  const handleRenameHorse = useCallback((name: string) => {
    if (!career) return;
    setCareer(renameHorse(career, name));
  }, [career]);
  const handleGoalieGo = useCallback(() => setCareer(c => c ? spendGoalieGo(c) : c), []);

  // Stake itself already left the casino's `bank` (see Casino.tsx's own
  // onSetBank call, which flows back into career.money on exit exactly like
  // any other casino loss) — this only records the bet so it can actually
  // settle against a real result at the next rollover (see advanceSeason's
  // settleBets call, careerFlow.ts).
  const handlePlaceBet = useCallback((bet: Omit<CompetitionBet, "id">) => {
    if (!career || !canPlaceCompetitionBet(career) || isOwnClub(career, bet.club)) return;
    const id = `bet-${career.season}-${(career.competitionBets ?? []).length}-${Math.round(Math.random() * 1e6)}`;
    setCareer({ ...career, competitionBets: [...(career.competitionBets ?? []), { ...bet, id }] });
  }, [career]);

  // Investments — every action below is a pure CareerState -> CareerState
  // function in lib/star/investments.ts; this is only the setCareer wiring.
  const handleBuyStake = useCallback((club: string, percent: number) => {
    if (!career) return;
    setCareer(buyStake(career, club, percent));
  }, [career]);
  const handleSellStake = useCallback((club: string, percent: number) => {
    if (!career) return;
    const sold = sellStake(career, club, percent);
    if (sold.money > career.money) sfx("coin-in");
    setCareer(sold);
  }, [career]);
  const handleTopUpClubBudget = useCallback((club: string, amount: number) => {
    if (!career) return;
    setCareer(topUpClubBudget(career, club, amount));
  }, [career]);
  const handleSignPlayerForOwnedClub = useCallback((club: string, playerId: string, fromClub: string, agreedFee?: number) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = signPlayerForOwnedClub(career, club, playerId, fromClub, agreedFee);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);
  // Reported directly, 14 Sep 2026: a majority (in this report, 100%)
  // shareholder shouldn't be FORCED through a vote to sell their own
  // player — the mandatory vote (Phase 2 of STAR_POWER_POLITICS.md's
  // proof-of-concept) made sense as a demonstration of the voting engine,
  // but in practice it's just a click-through obstacle for someone who
  // already owns the club outright. The sale now goes through directly;
  // `handleProposeSellPlayerVote` below is the OPTIONAL version, offered
  // as its own button on the confirmation screen for anyone who actually
  // wants to gauge fan reaction (and can still overrule a bad result).
  const handleSellPlayerFromOwnedClub = useCallback((club: string, playerId: string, agreedFee?: number, buyerClub?: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    // Looked up BEFORE the sale — the player is gone from this squad the
    // moment sellPlayerFromOwnedClub returns. Requested directly, 14 Sep
    // 2026: "these are transfers just like any other... there should be
    // news for them" — a boardroom sale to a real, named buyer is now real
    // transfer news, the same farewell/unveiling posts any other move gets.
    const playerName = findSquadEntry(career, club)?.squad.players.find(p => p.id === playerId)?.name;
    const result = sellPlayerFromOwnedClub(career, club, playerId, agreedFee, buyerClub);
    if (!result.ok) return { ok: false, reason: result.reason };
    let next = result.career;
    if (buyerClub && agreedFee !== undefined && playerName) {
      next = { ...next, media: generateForBoardroomSale(next, club, buyerClub, playerName, agreedFee, `boardroom-sale-${playerId}`) };
    }
    sfx("coin-in");
    setCareer(next);
    return { ok: true };
  }, [career]);
  const handleProposeSellPlayerVote = useCallback((club: string, playerId: string, agreedFee?: number, buyerClub?: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 91721 + career.week * 131 + playerId.length);
    const result = proposeSellPlayerVote(career, club, playerId, rng, agreedFee, buyerClub);
    if (!result.ok) return { ok: false, reason: result.reason };
    setPendingVote({ kind: "sellPlayer", proposal: result.proposal });
    setInvestmentsEntry({ tab: "boardroom", club, section: "squad" });
    setPhase("vote-ceremony");
    return { ok: true };
  }, [career]);

  // Phase 3: the same voting engine, put to two more real decisions — a
  // public kit vote, and a shareholder vote to elect you club president.
  const handleProposeKitVote = useCallback((club: string, optionA: ClubKit, optionB: ClubKit, favor: "a" | "b" | undefined) => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 40361 + career.week * 211 + club.length);
    const result = proposeKitVote(career, club, optionA, optionB, favor, rng);
    if (!result.ok) return { ok: false, reason: result.reason };
    setPendingVote({ kind: "kit", proposal: result.proposal });
    // Reported directly: putting a kit vote up used to dump you back on the
    // Investments screen's Market tab afterwards, not the club's own
    // Boardroom you were actually standing in — the whole Investments tree
    // unmounts (and loses its own internal tab/section state) the moment
    // the phase switches away to "vote-ceremony". Recording where you were
    // here means the SAME club's Powers tab reopens once the vote resolves.
    setInvestmentsEntry({ tab: "boardroom", club, section: "powers" });
    setPhase("vote-ceremony");
    return { ok: true };
  }, [career]);

  const handleProposePresidentVote = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 20887 + career.week * 307 + club.length);
    const result = proposePresidentVote(career, club, rng);
    if (!result.ok) return { ok: false, reason: result.reason };
    setPendingVote({ kind: "president", proposal: result.proposal });
    setInvestmentsEntry({ tab: "boardroom", club, section: "powers" });
    setPhase("vote-ceremony");
    return { ok: true };
  }, [career]);

  const handleVoteDone = useCallback((_accepted: boolean, overrule: boolean) => {
    if (!career || !pendingVote) return;
    const result = pendingVote.kind === "sellPlayer" ? resolveSellPlayerVote(career, pendingVote.proposal, overrule)
      : pendingVote.kind === "kit" ? { career: resolveKitVote(career, pendingVote.proposal), ok: true as const }
      : pendingVote.kind === "president" ? resolvePresidentVote(career, pendingVote.proposal, overrule)
      : pendingVote.kind === "bodyPresidency" ? resolveBodyPresidencyVote(career, pendingVote.proposal, overrule)
      : resolveRuleChangeVote(career, pendingVote.proposal, overrule);
    let nextCareer = result.career;
    // Same real transfer news as the direct-sell path — a sale that went
    // through a vote (or an overrule) is exactly as real a transfer.
    if (pendingVote.kind === "sellPlayer" && result.ok && pendingVote.proposal.buyerClub) {
      const { club, buyerClub, playerName, fee, playerId } = pendingVote.proposal;
      nextCareer = { ...nextCareer, media: generateForBoardroomSale(nextCareer, club, buyerClub, playerName, fee, `boardroom-sale-${playerId}`) };
    }
    setCareer(nextCareer);
    const backTo = (pendingVote.kind === "ruleChange" || pendingVote.kind === "bodyPresidency") ? "rule-book" : "investments";
    setPendingVote(null);
    setPhase(backTo);
  }, [career, pendingVote]);

  const handleProposeBodyPresidency = useCallback((body: GoverningBody) => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 13291 + career.week * 733 + body.length);
    const result = proposeBodyPresidencyVote(career, body, rng);
    if (!result.ok) return { ok: false, reason: result.reason };
    setPendingVote({ kind: "bodyPresidency", proposal: result.proposal });
    setPhase("vote-ceremony");
    return { ok: true };
  }, [career]);
  const handleReplaceManagerForOwnedClub = useCallback((club: string, managerName: string, agreedFee?: number) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = replaceManagerForOwnedClub(career, club, managerName, agreedFee);
    if (result.ok) {
      setCareer(result.career);
      // The Boardroom's own ownedClubs.managerName is a separate, fictional
      // record — real reads (team sheets, VersusScreen, this very Boardroom
      // header) all prefer the REAL saved lineup's manager first (see
      // Investments.tsx's ManagerPanel and 13 Sep 2026's "Manager showing
      // Vacant" fix), which an appointment never touched. Reported directly:
      // appointing a new manager took the fee but the name on screen stayed
      // whoever it was before. Writing the real name into the saved lineup
      // here is what actually makes the appointment visible everywhere.
      const existing = loadLineup(club);
      saveLineup(club, {
        formation: existing?.formation ?? DEFAULT_FORMATION,
        xi: existing?.xi ?? Array(11).fill(null),
        bench: existing?.bench,
        manager: managerName,
      });
    }
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleManagerNegotiationFailed = useCallback((club: string, managerName: string) => {
    if (!career) return;
    setCareer(recordFailedManagerNegotiation(career, club, managerName));
  }, [career]);

  // ── Phase 3 of STAR_POWER_POLITICS.md — the rest of the ownership layer ──
  const handleSetClubFormation = useCallback((club: string, formationId: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = setClubFormation(career, club, formationId);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleSetOwnedLineup = useCallback((club: string, lineup: SavedLineup) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = setOwnedLineup(career, club, lineup);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  // ── Owning the club you actually play for — more power, not less ──
  const handleAppointSelfCaptain = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = appointSelfCaptain(career, club);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleSetTalisman = useCallback((club: string, on: boolean) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = setTalisman(career, club, on);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleTransferSelfTo = useCallback((toClub: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = transferSelfTo(career, toClub);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleSetClubKit = useCallback((club: string, kit: ClubKit) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = setClubKit(career, club, kit);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleSetPresidentWage = useCallback((club: string, wage: number) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = setPresidentWage(career, club, wage);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleMergeClubs = useCallback((primaryClub: string, absorbedClub: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = mergeClubs(career, primaryClub, absorbedClub);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleSubmitRecommendation = useCallback((club: string, kind: RecommendationKind, detail: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = submitRecommendation(career, club, kind, detail);
    if ("ok" in result) return result;
    setCareer(result);
    return { ok: true };
  }, [career]);

  const handleHaveASon = useCallback(() => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = haveASon(career);
    if ("ok" in result) return result;
    setCareer(result);
    return { ok: true };
  }, [career]);

  const handleAgeUpSon = useCallback(() => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 61519 + career.week * 419 + (career.son?.age ?? 0));
    const result = ageUpSonWithPotion(career, rng);
    if ("ok" in result) return result;
    setCareer(result);
    return { ok: true };
  }, [career]);

  const handlePromoteSon = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = promoteSonToFirstTeam(career, club);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleTransferSon = useCallback((toClub: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = transferSon(career, toClub);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  // ── Phase 4 of STAR_POWER_POLITICS.md — the Rule Book ──────────────────
  const handleInvestInfluence = useCallback((body: GoverningBody, amount: number) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = investInfluence(career, body, amount);
    if ("ok" in result) return result;
    setCareer(result);
    return { ok: true };
  }, [career]);

  // Phase 5 of STAR_POWER_POLITICS.md: an optional bribe (§4.3) swaps real
  // votes toward "yes" the moment the tally is rolled — a real risk of
  // getting caught, reduced (never removed) by also hiring lawyers.
  const handleProposeRuleChange = useCallback((
    body: GoverningBody, change: Partial<RuleBook>, bribe?: { amount: number; useLawyers: boolean },
  ) => {
    if (!career) return { ok: false, reason: "No active career" };
    const rng = mulberry32(career.season * 82301 + career.week * 523 + JSON.stringify(change).length);
    const result = proposeRuleChangeVote(career, body, change, rng);
    if (!result.ok) return { ok: false, reason: result.reason };

    let proposal = result.proposal;
    let workingCareer = career;
    if (bribe && bribe.amount > 0) {
      const totalCost = bribe.amount + (bribe.useLawyers ? LAWYER_FEE : 0);
      if (totalCost > workingCareer.money) return { ok: false, reason: "Not enough money for that bribe" };
      workingCareer = { ...workingCareer, money: workingCareer.money - totalCost };
      proposal = { ...proposal, tally: bribeVote(proposal.tally, "yes", bribe.amount) };
      const caughtRng = mulberry32(career.season * 61001 + career.week * 907 + bribe.amount);
      if (rollCaught("bribery", bribe.useLawyers, caughtRng)) {
        workingCareer = applyGettingCaught(workingCareer, "bribery", bribe.amount, "Caught bribing a governing-body vote");
        pushNews(caughtNews(career, "bribe", consequenceFor("bribery", bribe.amount)));
      }
    }
    setCareer(workingCareer);
    setPendingVote({ kind: "ruleChange", proposal });
    setPhase("vote-ceremony");
    return { ok: true };
  }, [career, pushNews]);

  // ── Phase 7 of STAR_POWER_POLITICS.md — club facilities ─────────────────
  const handleRenameStadium = useCallback((club: string, name: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = renameStadium(career, club, name);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleUpgradeStadiumCapacity = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = upgradeStadiumCapacity(career, club);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleUpgradeTrainingGround = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = upgradeTrainingGround(career, club);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleUpgradeYouthAcademy = useCallback((club: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = upgradeYouthAcademy(career, club);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  // ── Phase 6 of STAR_POWER_POLITICS.md — forced movement and new competitions ──
  const handleForceClubIntoPremierLeague = useCallback((incomingClub: string) => {
    if (!career) return { ok: false, reason: "No active career" };
    const result = forceClubIntoPremierLeague(career, incomingClub);
    if (result.ok) setCareer(result.career);
    return { ok: result.ok, reason: result.reason };
  }, [career]);

  const handleCreateCompetition = useCallback((name: string, entrants: string[]) => {
    if (!career) return { ok: false, reason: "No active career" };
    const created = createCompetition(`comp-${career.season}-${(career.newCompetitions ?? []).length}`, name, entrants);
    if ("ok" in created) return created;
    const rng = mulberry32(career.season * 71011 + career.week * 617 + name.length);
    const strengthOf = (club: string) => career.league.find(t => t.name === club)?.strength ?? 70;
    const finished = playCompetitionToWinner(created, strengthOf, rng);
    setCareer({ ...career, newCompetitions: [...(career.newCompetitions ?? []), finished] });
    return { ok: true };
  }, [career]);

  const handleBuyFromBlackMarket = useCallback((boot: Boot, useLawyers: boolean) => {
    if (!career) return { ok: false, reason: "No active career" };
    const price = blackMarketPrice(boot.price) + (useLawyers ? LAWYER_FEE : 0);
    if (price > career.money) return { ok: false, reason: "Not enough money" };
    const stacking = career.currentBoot.id === boot.id;
    let next: CareerState = {
      ...career,
      money: career.money - price,
      currentBoot: stacking ? { ...boot, matches: career.currentBoot.matches + boot.matches } : { ...boot },
    };
    const rng = mulberry32(career.season * 33301 + career.week * 419 + boot.id.length);
    if (rollCaught("blackMarket", useLawyers, rng)) {
      next = applyGettingCaught(next, "blackMarket", price, `Caught buying banned boots (${boot.name})`);
      const news = caughtNews(career, "boots", consequenceFor("blackMarket", price));
      pushNews(news);
      setCareer(next);
      return { ok: true, caught: news.line };
    }
    setCareer(next);
    return { ok: true };
  }, [career, pushNews]);

  const handleOpenRelationshipGame = useCallback((kind: RelationshipKind) => {
    setRelationshipGameKind(kind);
    setPhase("relationship-game");
  }, []);

  // The new games (relgames/, Mikey 4 Oct 2026) hand back what moved, and
  // each is played once a week (relationships.ts).
  const markGamePlayed = (c: CareerState, kind: string): CareerState => {
    const p = c.relGamesPlayed;
    const same = p && p.season === c.season && p.week === c.week;
    return { ...c, relGamesPlayed: { season: c.season, week: c.week, kinds: [...(same ? p.kinds : []), kind] } };
  };
  const handleRelationshipGameComplete = useCallback((res: GameResult) => {
    if (!career || !relationshipGameKind) return;
    const gain = res.gain;
    // Costs the same energy as a training session (Mikey, 5 Oct 2026).
    let updated: CareerState = markGamePlayed({ ...career, money: Math.max(0, career.money - (res.cost ?? 0)), energy: Math.max(0, career.energy - TRAINING_ENERGY_COST) }, relationshipGameKind);
    if (relationshipGameKind === "happiness") {
      updated.happiness = applyGameGain(career.happiness, gain);
    } else {
      updated.relationships = {
        ...career.relationships,
        [relationshipGameKind]: applyGameGain(career.relationships[relationshipGameKind] as number, gain),
      };
    }
    // Unlock chain: the first boss meeting is a first step (v0.24: Relations
    // itself opens after the first game; a save from before still opens it here).
    if (relationshipGameKind === "boss" && career.unlocks && !career.achievements.includes("boss-meeting")) {
      updated = recordBossMeeting(updated);
      // v0.25.1 (Harry, 3 Oct 2026): stay on Relations — no "See all", which
      // led straight to Training — and its tour explains the page, then points
      // at Training. The tour is the announcement, so none waits on Home.
      if (gameFirst(career)) updated = markAnnounced(updated, ["relations"]);
      // The story order: straight back Home, where the gaffer says
      // "Training tomorrow" (story.ts, the "training" beat).
      if (isStory(career)) {
        checkAndSetAchievements(updated);
        setCareer(spendAction(updated));
        setRelationshipGameKind(null);
        setHomePage(1);
        setActiveNav("home");
        setPhase("dashboard");
        return;
      }
      setChainPop(gameFirst(career)
        ? { label: "The manager's penalties", unlocked: "Relations unlocked", stay: true }
        : { label: "Have a meeting with your boss", unlocked: "Next: buy your first phone" });
    }
    checkAndSetAchievements(updated);
    setCareer(spendAction(updated));
    setRelationshipGameKind(null);
    // played from the phone: back to the phone, on Relationships
    if (goBackRemembered()) return;
    setActiveNav("skills");
    setTrainingTab("life");
    setPhase("skills");
  }, [career, relationshipGameKind, goBackRemembered]);

  // One casino visit runs from walking in to walking out (the classic menu or
  // the 3D room). Leaving rolls once for a press story (lib/star/casinoScandal.ts:
  // the chance comes from the number of bets, capped at 25%). It replaces the
  // old hidden rule (a heavy loss told your sponsors one time in four).
  const casinoVisitStart = useRef<number | null>(null);
  // The packed phone app has no casino (Mikey, 5 Nov 2026): any way in lands back home.
  useEffect(() => {
    if (PACKED_APP && (phase === "casino-menu" || phase === "casino-3d")) { setActiveNav("home"); setPhase("dashboard"); }
  }, [phase]);
  useEffect(() => {
    const inCasino = phase === "casino-menu" || phase === "casino-3d";
    if (inCasino && casinoVisitStart.current === null && career) {
      casinoVisitStart.current = career.money;
      takeCasinoVisitBets();
    }
  }, [phase, career]);
  const endCasinoVisit = useCallback((c: CareerState): CareerState => {
    const start = casinoVisitStart.current ?? c.money;
    casinoVisitStart.current = null;
    const bets = takeCasinoVisitBets();
    const { career: rolled, story } = rollCasinoScandal(c, bets, c.money - start, Math.random());
    // garden XP (lib/star/gardenLevels.ts): casino play, by the bets placed this visit
    const after = addGardenXp(rolled, { kind: "casino", bets });
    if (!story) return after;
    try {
      return { ...after, media: generateForCareer(after, { kind: "casino-scandal", story: story.kind, step: story.step, bets: story.bets }, `casino-${after.casinoScandal?.count ?? 1}`) };
    } catch { return after; }
  }, []);

  const handleCasinoExit = useCallback((finalBank: number) => {
    if (!career) return;
    // Clamped: the casino owns the bank for the length of a session and hands
    // back a number, and a career with negative money has no way to recover.
    setCareer(endCasinoVisit({ ...career, money: Math.max(0, Math.round(finalBank)) }));
    if (goBackRemembered()) return;
    setActiveNav("home");
    setPhase("dashboard");
  }, [career, endCasinoVisit, goBackRemembered]);

  // The 3D casino: one game closed, its bank goes back into your money and
  // you stay in the room (the same rules as leaving the classic casino).
  const handleCasinoBank = useCallback((finalBank: number) => {
    setCareer(c => c ? { ...c, money: Math.max(0, Math.round(finalBank)) } : c);
  }, []);

  const handleContractComplete = useCallback((newContract: CareerState["contract"] | null) => {
    if (!career) return;
    if (newContract) {
      const signed: CareerState = { ...career, contract: newContract };
      signed.media = generateForCareer(signed, {
        kind: "contract", club: newContract.club, wage: newContract.wage,
        seasons: newContract.seasonsRemaining,
      }, `contract-s${career.season}`);
      setCareer(signed);
    }
    setContractOfferReason(null);
    setActiveNav("home");
    setPhase("dashboard");
  }, [career]);

  /**
   * A phase whose screen cannot be built is not a phase.
   *
   * Every guard below reads `phase === X && theStateThatScreenNeeds`, and that
   * state lives in React rather than in the save — so a phase that outlives it
   * matched no guard at all and fell through to the dashboard shell with none of
   * the dashboard in it. A blank screen with a nav bar, escapable only if you
   * noticed the nav was still there.
   *
   * Rather than add a fallback to each one, anything that cannot render is put
   * back on the dashboard, which is always renderable once a career exists.
   */
  useEffect(() => {
    if (!career) return;
    const missing =
      (phase === "training" && !trainingSkill)
      || (phase === "match" && !nextFixture)
      || (phase === "pre-match" && !nextFixture)
      || (phase === "post-match" && !(lastMatchStats && playedFixture))
      || (phase === "draw" && !pendingDraw)
      || (phase === "press" && !pressQuestion)
      || (phase === "dilemma" && !currentDilemma)
      || phase === "transfer-request"
      || (phase === "transfer-signing" && !pendingSignOffer)
      || (phase === "transfer-request-talk" && !talkOffer)
      || (phase === "relationship-game" && !relationshipGameKind)
      || (phase === "retirement" && !retirementCheck(career).mustRetire)
      || (phase === "final-season" && !retirementCheck(career).finalSeasonNext);
    if (missing) {
      reportBlankScreen(phase, career);
      noteBroke(`${phase} had nothing to draw`);
      setActiveNav(null);
      setPhase("dashboard");
    }
  }, [career, phase, trainingSkill, nextFixture, lastMatchStats, playedFixture,
      pressQuestion, currentDilemma, transferOffers, pendingSignOffer, relationshipGameKind, pendingDraw, talkOffer]);

  // The farewell lives only in this page's memory: a farewell phase without
  // it (or full time without a result) goes back to the final whistle.
  useEffect(() => {
    if (!career || !phase.startsWith("farewell-")) return;
    if (!farewell || (phase === "farewell-result" && !farewellStats)) {
      setPhase(!career.retired && retirementCheck(career).mustRetire ? "retirement" : "dashboard");
    }
  }, [career, phase, farewell, farewellStats]);

  // Game music (Settings → Game music, off by default; lib/star/gameMusic.ts).
  // Which screen has which music: lib/star/musicMoments.ts. The match, the
  // signature and the award nights set their own on top while they run.
  useEffect(() => {
    setMusicScene("page", careerScene({
      signedIn, titleOpen, career, phase, played: playedFixture, next: nextFixture,
      score: lastMatchStats ? { home: lastMatchStats.homeScore, away: lastMatchStats.awayScore } : null,
    }));
  }, [career, phase, lastMatchStats, playedFixture, nextFixture, signedIn, titleOpen]);
  useEffect(() => () => clearMusicScene("page"), []);

  // The menu stays up while a save loads when you came from it (its career is still the one you left).
  const menuDuringLoad = cloudLoading && (loadFromMenu.current || (titleOpen && !!career));
  useLayoutEffect(() => {
    if (!cloudLoading) loadFromMenu.current = false;
    setCareerWait({ loading: cloudLoading, menu: menuDuringLoad });
  }, [cloudLoading, menuDuringLoad]);
  useEffect(() => () => setCareerWait(null), []);

  // ---------- RENDER ----------
  // The first load's opening (BootScreen) stays up through this "Loading career…" and lifts here.
  if (!cloudLoading) bootDone();
  // Any later wait is a switch of save (card B5, lib/star/loading/careerWait.ts): from the main menu the menu stays
  // up as it was, and the golden ball comes over it only if the wait is a long one.
  if (cloudLoading && !menuDuringLoad) return <div className="min-h-screen bg-black" aria-busy="true" />;

  // A career only ever exists tied to an account — see the note on
  // `signedIn` above. Nothing past this point (ProfileSetup included) ever
  // runs signed out.
  if (!signedIn) {
    // the game's own title picture (card C1): Play now first; Google first where an account has careers already
    return <SignInScreen next={GAME_PATH} guest={noSignUpNeeded() ? <GuestPlayButton onDevice={playFirstOn() ? playWithoutAccount : undefined} /> : undefined}
      back={playFirstOn() && accountSavesHere() ? "account-here" : undefined} onPlay={playWithoutAccount} />;
  }

  if (saveClash) {
    return (
      <ClashAtLoad
        scope={scopeRef.current}
        clash={saveClash}
        onKeep={(keep, other) => {
          const clash = saveClash;
          const chosen = resolveSaveClash(scopeRef.current, clash, keep, other);
          setSaveClash(null);
          loadCareerIntoState(clash.slot, chosen);
        }}
        onLater={() => {
          const clash = saveClash;
          const chosen = deferSaveClash(scopeRef.current, clash);
          setSaveClash(null);
          loadCareerIntoState(clash.slot, chosen);
        }}
      />
    );
  }

  if (APP_SIGN_IN && appWelcome && titleOpen && !career && appWelcomeDue(listSaveSlots(scopeRef.current))) {
    return <SignInScreen next={GAME_PATH} place={appPlace()} onPlay={() => setAppWelcome(false)} />;
  }

  if (careersOpen && !cloudLoading) {
    return (
      <CareersPage
        mode={careersOpen}
        scope={scopeRef.current}
        saves={listSaveSlots(scopeRef.current)}
        activeSlot={activeSlot}
        currentCareer={career}
        onPlay={(slot, opened) => {
          setCareersOpen(null);
          if (titleOpen) { if (opened) setTitleOpen(false); else handleTitleLoad(slot); }
          else if (slot !== activeSlot || !career) handleSwitchSave(slot);
          else if (!opened) { if (settingsFromTitle) { handleExitToTitle(); setTitleOpen(false); } else handleBackFromSettings(); }
        }}
        onNew={(slot) => { setCareersOpen(null); handleTitleNewGame(slot); }}
        onDelete={handleDeleteSave}
        onReplace={(slot, wanted) => handleReplaceSave(slot, wanted).then((ok) => { if (ok) setCareersOpen(null); return ok; })}
        onRestored={handleRestoredSave}
        onSavesChanged={() => bumpSaves(v => v + 1)}
        onClose={() => setCareersOpen(null)}
      />
    );
  }

  if (hallOpen) {
    return <HallOfFame account={scopeRef.current} onBack={() => setHallOpen(false)} />;
  }

  if (titleOpen && storyOpen) return <StoryMode onExit={() => setStoryOpen(false)} />;
  if (titleOpen && globalSettings) {
    return (
      <GlobalSettingsScreen
        onBack={() => setGlobalSettings(false)}
        fullscreen={{ support: immersive.support, on: immersive.active, onToggle: immersive.toggle }}
        moveSaves={{ scope: scopeRef.current, onImported: handleImportedSaves }}
        career={career}
        slot={activeSlot}
        onCareers={() => setCareersOpen("play")}
      />
    );
  }
  if (titleOpen && signInFromMenu) return <SignInScreen next={GAME_PATH} back="from-game" onPlay={() => setSignInFromMenu(false)} />;
  if (titleOpen || menuDuringLoad) {
    const guestHere = scopeRef.current === ANON_SCOPE && deviceGuestHere();
    const waiting = broughtIn?.waiting && scopeRef.current !== ANON_SCOPE ? guestCareersWaiting(scopeRef.current).first : null;
    return (
      <>
      <CareerMenu
        career={career}
        saves={listSaveSlots(scopeRef.current)}
        activeSlot={activeSlot}
        onContinue={() => setTitleOpen(false)}
        onNewGameInSlot={cloudLoading ? () => {} : handleTitleNewGame}
        onCareers={setCareersOpen}
        onSettings={() => setGlobalSettings(true)}
        onStory={storyModeHere() ? () => setStoryOpen(true) : undefined}
        onHallOfFame={() => setHallOpen(true)}
        hallCount={hallCount}
        showPlayArea={everyoneIsTeam()}
        onSignIn={guestHere ? () => setSignInFromMenu(true) : undefined}
        waitingCareer={waiting ? { name: waiting.playerName ?? "Your player", onOpen: () => setPickSave(true) } : null}
      />
      {(pickSave || broughtIn && !broughtIn.told) && !cloudLoading && (
        <AfterSignIn
          userId={scopeRef.current}
          result={broughtIn?.told ? null : broughtIn}
          activeSlot={activeSlot}
          asking={pickSave}
          before={dropWaitingUpload}
          onCarryOn={() => setTitleOpen(false)}
          onBrought={(r) => { setPickSave(false); setBroughtIn(r); handleImportedSaves(r.moved[0]); }}
          onClose={() => { setPickSave(false); setBroughtIn(b => (b ? { ...b, told: true } : b)); }}
        />
      )}
      </>
    );
  }

  /**
   * The full multi-stage trial.
   *
   * Deliberately routed ABOVE the `profile-setup || !career` fall-through
   * further down, and deliberately not gated on the career having a club: a
   * trial is what a career has INSTEAD of a club, and the whole point of
   * splitting career creation in two was that this state can exist at all.
   *
   * Nothing is held in React here. Every stage result goes straight onto the
   * career, so closing the app between stages costs nothing — see
   * TrialSequence's own note.
   */
  /**
   * The clubs that came in.
   *
   * Offers are REGENERATED from the trial's own seed and its final score
   * rather than stored, exactly as the end-of-season transfer window already
   * does: neither of those numbers can move once the trial is over, so these
   * are the same clubs every time the screen is opened. Storing them would be
   * equivalent; re-rolling them would make this the most farmable screen in
   * the game.
   */
  /**
   * THE MANAGER'S VERDICT — before the newspaper, never instead of it.
   *
   * The man whose pitch you were on (or, if he did not come in for you, the
   * club that made the strongest offer) says what he thought and puts a
   * number on the table. See lib/star/signingTalk.ts for where that number
   * comes from — `offerWageFor`/`offerStanding`, the same curve as every
   * other wage in the game, with the trial score driving both halves of it.
   */
  /** Sign for a club from the trial's offers (was inline in ScoutOffers'
   *  onAccept; now also used by the manager's "Accept & sign"). */
  const signTrialOffer = (offer: ReturnType<typeof offersForTrial>[number]) => {
    if (!career) return;
          // ── The wildcard: they sign you and send you out to play ──
          //
          // Occasionally a big club's interest is real but its first team is
          // not somewhere you are getting into, so it signs you and loans
          // you two rungs down with a number on it. See `rollLoanWildcard`.
          const loan = rollLoanWildcard(
            offer.club, offer.division, offer.seasons,
            mulberry32((career.trial?.seed ?? 1) ^ 0x70a2 ^ offer.club.length),
          );
          // THE SIGNING. Everything a club brings — the league, the fixture
          // list, the squad, the manager, your number, the cups — arrives now,
          // in one call, onto the person the trial just built. On a loan that
          // is the club you are going TO play for, not the one that owns you.
          const homeClub = loan ? loan.hostClub : offer.club;
          const homeDivision = loan ? loan.hostDivision : offer.division;
          const wage = loan ? loan.wage : offer.wage;
          const clubs = loan ? loan.hostClubs : clubsForDivision(offer.division);
          // The agreed wage is passed through so the signing-on fee is a
          // multiple of the deal actually being signed rather than of the
          // fallback starter terms — see `signingOnFee` (economy.ts).
          const signed = attachClub(career, homeClub, clubs, homeDivision, wage);
          const withDeal: CareerState = {
            ...signed,
            contract: {
              club: loan ? loan.parentClub : offer.club,
              wage,
              goalBonus: loan ? goalBonusFor(wage) : offer.goalBonus,
              assistBonus: loan ? assistBonusFor(wage) : offer.assistBonus,
              seasonsRemaining: offer.seasons,
            },
            // The handshake is spent — it belongs to this signing and must
            // never follow the career into a later negotiation.
            agreedTerms: undefined,
            ...(loan ? { placement: startLoanSpell(loan, signed.seasonStats.goals) } : null),
          };
          // The whole league has teams at once, with no download (standInSquads.ts).
          setCareer(withStandInSquads(withDeal));
          setActiveNav("home");
          setPhase("trial-reward");
          // The real dressing room, now that there is one to fetch.
          fetchRealSquad(homeClub).then(squad => {
            setCareer(c => (c && c.player.club === homeClub ? { ...c, squad } : c));
          });
          fetchLeagueSquads(clubs).then(fresh => {
            setCareer(c => (c ? swapInSquads(c, fresh) : c));
          });
  };

  if (phase === "manager-talk" && career?.trial) {
    const offers = offersForTrial(career);
    const talking = talkingClubFor(career, offers);
    if (!talking) { setPhase("scout-offers"); return null; }
    const talk = managerTalkFor({
      trial: career.trial,
      club: talking.club,
      division: talking.division,
      clubStrength: talking.strength,
      playerFirstName: career.player.firstName,
      // Seeded off the trial, so re-opening this screen cannot re-roll a
      // better opening offer — the same anti-farming rule the offers
      // themselves are under.
      rng: mulberry32(career.trial.seed ^ 0x1a9b3),
    });
    // A new career's first contract is fixed: ★35 a week, sign it, no
    // haggling and no other clubs (Mikey, 25 Oct 2026).
    const firstContract = isStory(career);
    const talkShown = firstContract ? { ...talk, openingWeekly: FIRST_CONTRACT_WAGE } : talk;
    return (
      <ManagerTalk
        talk={talkShown}
        managerName={loadLineup(talking.club)?.manager || "The manager"}
        onNegotiate={firstContract ? undefined : () => setPhase("wage-talk")}
        // Mikey, 28 Sep 2026: three clear choices — sign now at his first
        // number, negotiate, or look at the other clubs that came in.
        onAccept={() => {
          const agreed = { ...career, agreedTerms: { club: talking.club, wage: talkShown.openingWeekly } };
          const offer = offersWithAgreedTerms(agreed, offersForTrial(agreed)).find(o => o.club === talking.club);
          if (offer) signTrialOffer(offer);
          else { setCareer(agreed); setPhase("scout-offers"); }
        }}
        onSeeOthers={firstContract ? undefined : () => setPhase("scout-offers")}
        onSettings={() => openSettings()}
      />
    );
  }

  /**
   * …AND HAGGLING OVER IT.
   *
   * The existing negotiation, unchanged: `negotiation.ts`'s round-based
   * haggle drawn by `NegotiationScreen` — two desks, the counterpart's mood
   * on an actual face, a real walkout if you push a mood that has gone. It
   * opens on the exact state the conversation just showed you
   * (`talk.negotiation`), so what he said he would pay and what he opens
   * with cannot disagree.
   *
   * Conducted in a SEASON'S wages rather than a weekly one — see the note in
   * signingTalk.ts. The engine's own rounding steps in ★100s, which is
   * granularity on a season's money and a tenfold distortion on a ★10-a-week
   * National League wage.
   */
  if (phase === "wage-talk" && career?.trial) {
    const offers = offersForTrial(career);
    const talking = talkingClubFor(career, offers);
    if (!talking) { setPhase("scout-offers"); return null; }
    const talk = managerTalkFor({
      trial: career.trial,
      club: talking.club,
      division: talking.division,
      clubStrength: talking.strength,
      playerFirstName: career.player.firstName,
      rng: mulberry32(career.trial.seed ^ 0x1a9b3),
    });
    return (
      <NegotiationScreen
        mode="selling"
        // ── It says WHO and WHY, because this screen can be arrived at with
        //    no memory of the conversation that led to it ──
        //
        // Reported as landing on a negotiation with no idea which club was
        // interested. The conversation before it does say (and its own note
        // records the real layout bug that hid it), but this screen is also
        // where a reload or a distracted tap can put you, and it used to name
        // only the player. The club and the reason are in the title now.
        playerName={`${career.player.firstName} ${career.player.lastName}: terms with ${talking.club}`}
        marketValue={weeklyToSeason(talk.fairWeekly, talk.division)}
        counterpartLabel={talking.club}
        counterpartRole="The club"
        initialState={talk.negotiation}
        onDone={(finalSeasonPrice) => {
          const weekly = agreedWeeklyWage(finalSeasonPrice, talk.club, talk.division);
          // Push a manager too far and he no longer walks away (Mikey, 1 Oct
          // 2026): the club comes back with a worse, final offer — the only
          // one on the table if it is the only club. The offer screen marks it.
          setCareer({ ...career, agreedTerms: weekly === null
            ? { club: talk.club, wage: Math.max(1, Math.round(talking.wage * SOURED_OFFER_SHARE)), soured: true }
            : { club: talk.club, wage: weekly } });
          setPhase("scout-offers");
        }}
        onSettings={() => openSettings()}
      />
    );
  }

  if (phase === "scout-offers" && career?.trial) {
    const offers = offersWithAgreedTerms(career, offersForTrial(career));
    return (
      <ScoutOffers
        trial={career.trial}
        offers={offers}
        playerName={career.player.firstName}
        // ── Nobody offered terms. That is no longer "nowhere" ──
        //
        // A club down the leagues will take you into its youth team for a
        // season and have a look at you, which is what real football does
        // with a sixteen-year-old nobody will sign. Below
        // `YOUTH_INTEREST_BELOW` (youth.ts) even that does not happen, and
        // the free-agent life — ★10 a week and a garden gym — is exactly
        // where you go, unchanged.
        youthClub={youthTaker?.club ?? null}
        onNoOffers={() => setPhase(youthOrFreeAgent())}
        onAccept={offer => signTrialOffer(offer)}
        onSettings={() => openSettings()}
      />
    );
  }

  /**
   * Life with no club. Routed above the `profile-setup || !career`
   * fall-through for the same reason the trial is: a clubless career is a real
   * career, and the ordinary dashboard has nothing to show it.
   */
  if (phase === "free-agent" && career) {
    return (
      // Only offer the trial when there is one left to play. This guard used
      // to live in the child as a presentational check, which meant any
      // reordering of its JSX re-opened the blank-screen bug above.
      <FreeAgentShell
        career={career}
        onCareer={next => setCareer(next)}
        onTrial={career.trial && !trialComplete(career.trial)
          ? () => setPhase("trial-stages")
          : undefined}
        onSettings={() => openSettings()}
      />
    );
  }

  /**
   * THE YOUTH TEAM / THE RESERVES.
   *
   * Routed above the ordinary dashboard for the same reason the free-agent
   * shell is: the club dashboard is about being in a team, and a player who
   * is not in it has nothing to put on most of it. Unlike a free agent he
   * does have a club, so the league, the table and the settings screen are
   * all still real and still reachable from here.
   */
  if (phase === "youth" && career?.placement?.kind === "youth") {
    return (
      <YouthTeam
        career={career}
        seasonOver={seasonOver}
        onPlayWeek={handleYouthWeek}
        onTrain={handleTrain}
        onPromote={handleYouthPromotion}
        onLeague={() => { openFromHere("league"); setActiveNav(null); }}
        onSettings={() => openSettings()}
        onHome={() => handleNavigate("home")}
      />
    );
  }

  /**
   * A youth-team player has no first-team match to walk out for, so the
   * pre-match screen is his youth week instead.
   *
   * Deliberately an interception at the routing level rather than a change
   * to the dashboard or to the pre-match screen: both of those belong to
   * everybody, and neither should grow an "unless he is in the youth team"
   * branch for this.
   */
  if (phase === "pre-match" && career?.placement?.kind === "youth") {
    setPhase("youth");
    return null;
  }

  /**
   * A loan with a number on it is set dressing unless the number is in
   * front of you — so once a week, on the way to the match, it is.
   * `loanBriefWeek` makes it once a week rather than once a fixture: a
   * reminder, not a toll gate.
   */
  if (phase === "pre-match" && career?.placement?.kind === "loan" && loanBriefWeek !== career.week) {
    return (
      <LoanBrief
        career={career}
        onContinue={() => setLoanBriefWeek(career.week)}
      />
    );
  }

  /**
   * A FINISHED trial goes straight to the offers, never back to the
   * sequencer.
   *
   * The sequencer renders `null` once there are no stages left, and it only
   * ever leaves that state through a 1.4-second timer. But the career is
   * written to disk the instant the last stage ends, while the phase pointer
   * still says "trial-stages" — so closing the tab, refreshing, or simply
   * letting a phone lock the screen inside that window brought you back to a
   * blank page with no navigation and no other route to the offers. A
   * permanently stranded career. Found by an independent check of the review,
   * not by playing it.
   */
  if (phase === "trial-stages" && career?.trial && trialComplete(career.trial) && !trialEndingRef.current) {
    setPhase(afterTrialPhase(career));
    return null;
  }

  if (phase === "trial-stages" && career?.trial) {
    return (
      <TrialSequence
        trial={career.trial}
        playerName={career.player.firstName}
        penaltyRunup={careerPenaltyRunup(career)}
        freeKickRunup={careerFreeKickRunup(career)}
        skills={{
          power: career.skills.power,
          technique: career.skills.technique,
          // The dribbling stage runs on this and nothing else.
          pace: career.skills.pace,
        }}
        onMainMenu={handleExitToTitle}
        onSettings={() => setPhase("settings")}
        onTrial={t => setCareer(c => (c ? { ...c, trial: t } : c))}
        onEnding={showing => { trialEndingRef.current = showing; }}
        onComplete={(score, t) => {
          const finished = { ...career, trial: { ...t } };
          setCareer(finished);
          void score;   // read back off the trial by the offers screen
          // The manager who watched you speaks first now, and only when
          // there is somebody to speak — a trial nobody came in for goes
          // straight to the page that says so.
          setPhase(afterTrialPhase(finished));
        }}
      />
    );
  }

  /**
   * ── YOU GOT LOANED OUT AND NOBODY SAID SO ──
   *
   * Reported directly: *"you got loaned out. You got loaned out. It just
   * didn't tell you anything."* Two separate things were wrong and both are
   * here, because both are one value at this call site:
   *
   *  1. `club` was `career.player.club`, which on a loan is the club you are
   *     being SENT TO. So the back page and the signature both named a club
   *     you had never heard of and the club that had actually signed you was
   *     never mentioned. It is `contract.club` now — the club whose contract
   *     you are signing, which is the same value on every non-loan signing
   *     and the parent club on a loan.
   *  2. `LoanBrief` existed and explained the whole thing, and only ever
   *     rendered at `phase === "pre-match"` — several taps and one dashboard
   *     later. It now runs straight off the back of the signing.
   */
  if (phase === "trial-reward" && career) {
    const onLoan = career.placement?.kind === "loan";
    return (
      <TrialReward
        playerName={`${career.player.firstName} ${career.player.lastName}`}
        surname={career.player.lastName}
        club={career.contract?.club ?? career.player.club}
        terms={career.contract ? {
          wage: career.contract.wage, seasons: career.contract.seasonsRemaining,
          goalBonus: career.contract.goalBonus, assistBonus: career.contract.assistBonus,
          appearanceFee: career.contract.appearanceFee, loyaltyBonus: career.contract.loyaltyBonus,
          squadNumber: career.squadNumber,
          position: (POSITION_NAMES as Record<string, string>)[career.player.position] ?? career.player.position,
        } : undefined}
        onDone={() => {
          pushNews(signingNews(career, career.contract?.club ?? career.player.club));
          setActiveNav("home");
          setPhase(onLoan ? "loan-brief" : "dashboard");
        }}
        // The signing scene (Harry, 30 Sep 2026): you and this club's manager.
        career={career}
        managerName={career.manager?.name || loadLineup(career.contract?.club ?? career.player.club)?.manager || undefined}
      />
    );
  }

  /** The loan, explained the moment it happens — see the note above. */
  if (phase === "loan-brief" && career?.placement?.kind === "loan") {
    return (
      <LoanBrief
        career={career}
        intro
        onContinue={() => {
          // The weekly reminder is a reminder, and this week has just had
          // the full version — so it is marked seen rather than shown twice
          // in a row on the way to the very first match.
          setLoanBriefWeek(career.week);
          setActiveNav("home");
          setPhase("dashboard");
        }}
      />
    );
  }
  if (phase === "loan-brief") { setPhase("dashboard"); return null; }

  if (phase === "profile-setup" || !career) {
    return <><ProfileSetup onComplete={handleProfileComplete} onMainMenu={() => setTitleOpen(true)} lastCareer={lastCareerTargets(hallEntries)} /><SoundAsk careers={listSaveSlots(scopeRef.current).filter((s) => !s.empty).length} /></>;
  }

  if (phase === "season-awards" && career?.lastSeasonAwardStats) {
    // The 3D awards night: Leo's 24 Oct update only; off, the awards page as before.
    return leoUpdateOn("awardsNight")
      ? <SeasonAwardsNight career={awardsCareer ?? career} onContinue={handleSeasonAwardsContinue} />
      : <SeasonAwardsScreen career={awardsCareer ?? career} onContinue={handleSeasonAwardsContinue} />;
  }

  if (phase === "ladder" && career?.ladderNews) {
    return (
      <LadderScreen
        career={career}
        onContinue={() => { setActiveNav("home"); setPhase("dashboard"); }}
      />
    );
  }

  if (phase === "training" && trainingSkill) {
    // Pick a level first (90 per skill, stars on each), then play it. A level
    // sets its own difficulty and its own fixed picture; `skills` still goes
    // to the engine's own `launch`, so a strike in training is the same
    // strike it would be in a match.
    if (trainingLevel === null) {
      return (
        <PitchScope>
          <TrainingLevelSelect
            career={career}
            skill={trainingSkill}
            onPlay={setTrainingLevel}
            // The story's two drills have to be done: no Back (Mikey's playtest, 24 Oct 2026).
            onBack={trainingDayOn(career) && trainingDayLeft(career).includes(trainingSkill) ? undefined : () => {
              setTrainingSkill(null);
              setPhase(career.placement?.kind === "youth" ? "youth" : "skills");
            }}
          />
          {/* The first time: start at level 1 (v0.24, P2-56). */}
          {career.unlocks && !hasSeen(career, "level-tut") && (
            <PointerTour forced={!!career?.unlocks?.story} key="level-tut" steps={isStory(career) ? [{ ...LEVEL_TOUR[0], text: "" }] : LEVEL_TOUR} onDone={() => setCareer(c => (c ? markSeen(c, "level-tut") : c))} />
          )}
        </PitchScope>
      );
    }
    // v0.24 (P2-57, P2-58): no "Level 1 · How it works" card in front of the
    // drill. The first time you play a drill its tutorial sits ON it; after
    // that a "?" brings it back. A save from before the unlock chain keeps the
    // old rule (level 1 explains itself), just on the pitch now.
    const drillKey = `${trainingSkill}-${trainingLevel}`;
    const drillFirst = career.unlocks ? !hasSeen(career, `drill-${trainingSkill}`) : trainingLevel === 1;
    const drillAuto = drillFirst && drillAutoDone !== drillKey;
    const closeDrillHelp = () => {
      if (drillAuto) {
        setDrillAutoDone(drillKey);
        if (career.unlocks) setCareer(c => (c ? markSeen(c, `drill-${trainingSkill}`) : c));
      }
      setDrillHelp(false);
    };
    return (
      <PitchScope>
        <DrillIntroOff>
          <TrainingMinigame
            key={drillKey}
            waiting={drillAuto || drillHelp}
            skill={trainingSkill}
            trainingLevel={trainingLevel}
            levelStars={starsOf(career, trainingSkill)}
            skillKeep={career.skillKeep}
            skills={career.skills}
            glow={clubTheme(career.player.club, career).glow}
            onComplete={handleTrainingComplete}
            onExit={trainingDayOn(career) && trainingDayLeft(career).includes(trainingSkill) ? undefined : () => setTrainingLevel(null)}
          />
        </DrillIntroOff>
        {drillAuto || drillHelp
          ? <DrillTutorial skill={trainingSkill} first={!!career.unlocks && career.unlocks.drills === 0} onClose={closeDrillHelp} />
          : <DrillHelpButton onClick={() => setDrillHelp(true)} />}
      </PitchScope>
    );
  }

  if (phase === "match" && nextFixture) {
    // European and international opponents are not in your division, so the
    // fixture carries their strength.
    // Playing away is worth about a goal a game to the home side in real
    // football, and every OTHER fixture in this game has always modelled it —
    // simulateOtherFixtures gives the home team +3, and so does a match you are
    // dropped for. The one match you actually play was the exception.
    const baseStrength = nextFixture.opponentStrength
      ?? career.league.find((t) => t.name === nextFixture.opponent)?.strength
      ?? 65;
    // The same rule "Sim this match" uses (lib/star/matchInputs.ts).
    const oppStrength = opponentMatchStrength(baseStrength, nextFixture.home);
    // Your worn boots actually count now: they add to the power/technique the shot
    // physics uses (capped at 100). This affects the SHOT, not the aim arrow — the
    // arrow is a fixed-scale drag indicator and never grows with power.
    const bootMatchesLeft = career.currentBoot.matches > 0;
    const effectivePower = Math.min(100, career.skills.power
      + (bootMatchesLeft ? career.currentBoot.power : 0) + gymSkillBonus(career).power);
    const effectiveTechnique = Math.min(100, career.skills.technique
      + (bootMatchesLeft ? career.currentBoot.technique : 0));
    // Your boots, or a Premium/Elite KIB can drunk before this match.
    const canCurve = (bootMatchesLeft && !!career.currentBoot.curve) || !!career.kibAbility?.curve;
    const canExtraTouch = (bootMatchesLeft && !!career.currentBoot.extraTouch) || !!career.kibAbility?.extraTouch;
    // The first-match tour holds the match while it shows, so the first
    // chance never comes before its last step (playtest 25 Oct 2026).
    const matchTourOn = matchTourReady && isStory(career) && (career.careerStats?.appearances ?? 0) === 0 && !hasSeen(career, "match-tour");
    const conditionsNow = leoUpdateOn("weather") ? matchConditions(career, nextFixture) : conditionsFor(career.season, nextFixture.week, career.homeCity);
    return (
      <PitchScope>
       <div className="min-h-screen sk-shell bg-gray-950 text-white py-4 px-3">
        <PcMatchLayout career={career}>
          <Match3DLayer wide people={(career.squad ?? []).filter(p => p.position !== "GK").slice(0, 14).map(p => p.id)} rivals={() => (opponentStartingXI(intlMatchCareer ?? career, nextFixture) ?? []).map(p => p.id)} place={matchPlace(career, nextFixture, conditionsNow)} tod={matchTodFor(career.season, nextFixture.week, career.homeCity)} hold={matchTourOn}>
          <CanvasMatch
            skills={{ power: effectivePower, technique: effectiveTechnique }}
            canCurve={canCurve}
            canExtraTouch={canExtraTouch}
            keeperStrength={oppStrength}
            position={career.playAs ?? career.player.position}
            teamRelationship={career.relationships.team}
            career={intlMatchCareer ?? career}
            fixture={nextFixture}
            oppStrength={oppStrength}
            onComplete={handleMatchComplete}
            startMinute={selection?.onAt ?? 0}
            plannedOffAt={selection?.offAt}
            duties={duties ?? undefined}
            // Leo's update, "weather" (lib/star/matchWeather.ts): off = exactly as before.
            conditions={conditionsNow}
            seed={career.season * 1000 + career.week}
            onGoalScored={handleGoalScored}
            onGoalClip={handleGoalClip}
            pressure={pressureForDivision(career.division)}
            penaltyRunup={careerPenaltyRunup(career)}
            freeKickRunup={careerFreeKickRunup(career)}
            leadIn={careerBuildUp}
          />
          </Match3DLayer>
          {/* A new career's first match: the energy and Low/Medium/High, the
              play style and the speed, once (Mikey's playtest, 24 Oct 2026). */}
          {matchTourOn && (
            <PointerTour forced key="match-tour" steps={[
              { target: "match-energy", text: "Your ENERGY. Pick Low, Medium or High. High: the ball comes to you more, but energy drops fast" },
              { target: "match-playstyle", text: "How you play: more attacking or more defensive" },
              { target: "match-speed", text: "Tap here to speed the match up" },
            ]} onDone={() => setCareer(c => (c ? markSeen(c, "match-tour") : c))} />
          )}
        </PcMatchLayout>
       </div>
      </PitchScope>
    );
  }

  if (phase === "goal-replay" && watchingReplay) {
    return (
      <div
        className="min-h-screen bg-gray-950 text-white py-4 px-3"
        style={{ backgroundImage: "radial-gradient(70% 45% at 50% 0%, rgba(16,185,129,0.16), transparent 70%)" }}
      >
        <div className="max-w-sm mx-auto">
          <button
            onClick={() => { setWatchingReplay(null); setPhase("settings"); }}
            className="mb-2 flex items-center gap-1 px-3 py-1.5 bg-gray-700 rounded-lg text-xs font-black text-white hover:bg-gray-600"
          >
            ← Back to Settings
          </button>
          {watchingReplay.clipId ? (
            // The recording itself: the exact goal, from three cameras.
            <GoalClipViewer
              clipId={watchingReplay.clipId}
              title={watchingReplay.label}
              fallback={<CanvasMatch key={watchingReplay.id} career={career} replayOf={watchingReplay} />}
            />
          ) : (
            <CanvasMatch
              key={watchingReplay.id}
              career={career}
              replayOf={watchingReplay}
            />
          )}
        </div>
      </div>
    );
  }

  if (phase === "intl-callup" && intlDue !== null) {
    const decision = decide(career, intlDue);
    return (
      <CallUpScreen
        decision={decision}
        onContinue={() => {
          let next = applyDecision(career, decision);
          const rec = next.international ?? { decided: [], callUps: 0, snubs: 0, matches: [] };
          next = { ...next, international: { ...rec, callUps: rec.callUps + (decision.called ? 1 : 0), snubs: rec.snubs + (decision.called ? 0 : 1) } };
          // Named in the squad: the club, the press and you post about it,
          // once (the cycle id carries the period).
          if (decision.called) {
            next = { ...next, media: generateForCallUp(next, decision.nation, next.international?.callUps ?? 1,
              decision.period.label, `callup-${decision.period.key}`) };
          }
          setCareer(next);
          setActiveNav("home");
          setPhase("dashboard");
        }}
      />
    );
  }

  if (phase === "intl-tournament" && tournDue) {
    const opened = openTournament(career);
    if (opened) {
      const year = seasonStartYear(career.player.startYear, career.season) + 1;
      return (
        <TournamentScreen
          // Not going: show it played out, winner and all.
          state={opened.entered && opened.selected ? opened : (applyTournament(career, opened).tournament ?? opened)}
          mode="squad"
          year={year}
          onContinue={() => {
            setCareer(applyTournament(career, opened));
            setActiveNav("home");
            setPhase("dashboard");
          }}
        />
      );
    }
  }

  if (phase === "watched" && watched) {
    return <WatchedResult career={career} match={watched} onContinue={() => continueAfterMatch(career, false)} />;
  }

  if (phase === "intl-watched" && watchedFixture) {
    return (
      <WatchedScreen
        career={career}
        fixture={watchedFixture}
        onContinue={() => { setWatchedFixture(null); setActiveNav("home"); setPhase("dashboard"); }}
      />
    );
  }

  if (phase === "intl-tournament-table" && career.tournament?.season === career.season) {
    return (
      <TournamentScreen
        state={career.tournament}
        mode="progress"
        year={seasonStartYear(career.player.startYear, career.season) + 1}
        message={career.knockoutMessage}
        onContinue={() => { setActiveNav("home"); setPhase("dashboard"); }}
      />
    );
  }

  if (phase === "post-match" && lastMatchStats && playedFixture) {
    return (
      <>
      <PostMatch
        stats={lastMatchStats}
        homeTeam={playedFixture.home ? myTeam(playedFixture) : playedFixture.opponent}
        awayTeam={playedFixture.home ? playedFixture.opponent : myTeam(playedFixture)}
        youAreHome={playedFixture.home !== false}
        competition={playedFixture.kind && playedFixture.kind !== "league" ? fixtureLabel(playedFixture) : undefined}
        knockout={career.knockoutMessage}
        starBefore={lastStarChange?.from}
        starAfter={lastStarChange?.to ?? starsNow(career)}
        rel={lastRelChange ?? undefined}
        bootsWornOut={bootsJustWoreOut && isOpen(career, "shop")}
        star={lastMatchStar ?? undefined}
        // v0.24 (P2-84): the achievements pop up by themselves, no Next
        // button — AchievementToasts below, not PostMatch's own card.
        achievements={[]}
        onContinue={handlePostMatchContinue}
      />
      {/* The pop-ups wait for the star bar, level-up refill and all. */}
      {matchToasts.length > 0 && <AchievementToasts items={matchToasts} delay={achievementToastDelay(lastStarChange?.from, lastStarChange?.to ?? starsNow(career))} onDone={() => setMatchToasts([])} />}
      </>
    );
  }

  if (phase === "draw" && pendingDraw) {
    return (
      <CupDrawReveal
        competition={pendingDraw.competition}
        round={pendingDraw.round}
        yourClub={career.player.club}
        onContinue={() => {
          setPendingDraw(null);
          continueAfterMatch(career, false, true);
        }}
      />
    );
  }

  if (phase === "knockout-roundup" && pendingKo) {
    return (
      <KnockoutRoundup
        competition={pendingKo.competition}
        stages={pendingKo.stages}
        nextLine={pendingKo.nextLine}
        you={career.player.club}
        onContinue={() => { setPendingKo(null); continueAfterMatch(career, false); }}
      />
    );
  }

  if (phase === "playoff-roundup" && career.playOffState) {
    const table = sortLeague(career.league).map((t) => t.name);
    const upcoming = nextFixtureFor(career);
    const nextPo = upcoming?.kind === "playoff" ? upcoming : undefined;
    const po = career.playOffState;
    const you = career.player.club;
    const nextLine = nextPo
      ? `${nextPo.round} · ${nextPo.round === "Play-Off Final" && po.format !== "six" ? "at Wembley v" : nextPo.home ? "home to" : "away at"} ${shortClub(nextPo.opponent)}`
      : po.promoted === you ? "Promoted!"
      : po.promoted ? `${shortClub(po.promoted)} go up`
      : "Out of the play-offs";
    return (
      <PlayOffRoundup
        bracket={buildBracket(po, you, (c) => table.indexOf(c) + 1, nextPo?.round)}
        title={leagueNameFor(divisionOf(career))}
        nextLine={nextLine}
        you={you}
        onContinue={() => continueAfterMatch(career, false, true)}
      />
    );
  }

  if (phase === "deadline-day") {
    return (
      <DeadlineDayRoundup
        career={career}
        onContinue={() => {
          // Marked seen on the object handed straight back into the chain —
          // not two state writes — so a resumed continueAfterMatch reads the
          // update immediately instead of racing the next render.
          const next = { ...career, deadlineDayShownFor: career.lastTransferWindowKey };
          setCareer(next);
          continueAfterMatch(next, false, true);
        }}
      />
    );
  }

  // Straight out of the ground it is a moment with a Continue — its own
  // standalone screen, same as it always was. Reached from the nav
  // ("browse") it falls through to the DashboardShell render below instead
  // — full-bleed (see DashboardShell's own prop), so the bottom nav stays
  // on screen under it and there's nothing left needing a back button.
  if (phase === "media" && activeNav !== "media") {
    return (
      <>
        <MediaFeed career={career} mode="moment" onContinue={handleMediaContinue} onToggleLike={handleToggleLike} onVote={handleVote} />
        {/* The first time: what this screen is (v0.24, P2-85). */}
        {career.unlocks && !hasSeen(career, "reactions-tut") && (
          <PointerTour forced={!!career?.unlocks?.story} key="reactions-tut" steps={REACTIONS_TOUR} onDone={() => setCareer(c => (c ? markSeen(c, "reactions-tut") : c))} />
        )}
      </>
    );
  }

  if (phase === "legacy") {
    // The career overview replaces the old end screen (Leo, 5 Oct 2026:
    // "You don't have to keep the old screen. Just replace it with this one").
    return (
      <>
      <CareerOverview
        career={career}
        share={{ onLink: () => setLinkEntry(hallEntryFor(career)) }}
        actions={[
          { icon: "🏛️", label: "Hall of Fame", onClick: () => { setHallOpen(true); window.scrollTo({ top: 0 }); } },
          { icon: "＋", label: "New career", onClick: handleFullReset, primary: true },
          { icon: "☰", label: "Menu", onClick: () => setTitleOpen(true) },
        ]}
      />
      {linkEntry && <ShareLinkSheet entry={linkEntry} onClose={() => setLinkEntry(null)} />}
      </>
    );
  }

  if (phase === "retirement") {
    return <FinalWhistle career={career} onRetire={handleHangThemUp} />;
  }

  // ── The farewell match (Leo, 6 Oct 2026) ──
  // Invite → team sheets → guard of honour → the real match → full time →
  // retire. Played on a stand-in career (lib/star/farewell.ts) and credited
  // to nothing; the career keeps one line of it (career.farewell).
  if (phase.startsWith("farewell-") && farewell) {
    const fc = farewell.career;
    const sides = farewell.sides;
    if (phase === "farewell-invite") {
      return (
        <FarewellInvite
          career={career}
          sides={sides}
          onPlay={() => setPhase("farewell-sheets")}
          onSkip={() => handleRetire(farewellSkipped(career))}
        />
      );
    }
    if (phase === "farewell-sheets") {
      const md = matchdayFor(fc, farewell.fixture, true, undefined, sides.ours.lineup.bench,
        { formation: formationOf(sides.ours.lineup.formation), xi: sides.ours.lineup.xi });
      return (
        <VersusScreen
          matchday={md}
          date="One last game"
          // Short, so the Back button never covers it (playtest, 6 Oct 2026); the
          // invite already names the club putting it on.
          competition="Farewell match"
          clubKits={fc.clubKits}
          onKickOff={() => setPhase("farewell-walkout")}
          onBack={() => setPhase("farewell-invite")}
        />
      );
    }
    if (phase === "farewell-walkout") {
      return <GuardOfHonour career={career} sides={sides} onDone={() => setPhase("farewell-match")} />;
    }
    if (phase === "farewell-match") {
      // Your boots and your can count, as in any match.
      const bootLeft = career.currentBoot.matches > 0;
      const power = Math.min(100, career.skills.power + (bootLeft ? career.currentBoot.power : 0));
      const technique = Math.min(100, career.skills.technique + (bootLeft ? career.currentBoot.technique : 0));
      return (
        <PitchScope>
          <div className="min-h-screen sk-shell bg-gray-950 text-white py-4 px-3">
            <div className="max-w-sm mx-auto">
              <CanvasMatch
                skills={{ power, technique }}
                canCurve={(bootLeft && !!career.currentBoot.curve) || !!career.kibAbility?.curve}
                canExtraTouch={(bootLeft && !!career.currentBoot.extraTouch) || !!career.kibAbility?.extraTouch}
                keeperStrength={sides.rivals.strength}
                position={career.player.position}
                teamRelationship={100}
                career={fc}
                fixture={farewell.fixture}
                oppStrength={sides.rivals.strength}
                onComplete={(stats) => { setFarewellStats(stats); setPhase("farewell-result"); }}
                startMinute={0}
                duties={farewellDuties()}
                conditions={conditionsFor(career.season, 40, career.homeCity)}
                seed={farewellSeed(career)}
                pressure={0.3}
                penaltyRunup={careerPenaltyRunup(career)}
                freeKickRunup={careerFreeKickRunup(career)}
                farewell={{ offAt: FAREWELL_OFF_AT, onOvation: (m) => { if (ovationLook() === "new") setOvationAt(m); } }}
              />
            </div>
          </div>
          {ovationAt !== null && (
            <StandingOvation career={career} sides={sides} minute={ovationAt} onDone={() => setOvationAt(null)} />
          )}
        </PitchScope>
      );
    }
    if (phase === "farewell-result" && farewellStats) {
      return (
        <FarewellResult
          career={career}
          sides={sides}
          stats={farewellStats}
          onDone={() => handleRetire(farewellRecordFrom(farewellStats, sides))}
        />
      );
    }
  }

  if (phase === "final-season") {
    return <FinalSeasonNotice career={career} onContinue={handlePlayOn} />;
  }

  if (phase === "transfer-signing" && pendingSignOffer) {
    return (
      <TransferSigning
        playerName={`${career.player.firstName} ${career.player.lastName}`}
        club={pendingSignOffer.offer.club}
        terms={{
          wage: pendingSignOffer.offer.wage, seasons: pendingSignOffer.offer.seasons,
          goalBonus: pendingSignOffer.offer.goalBonus, assistBonus: pendingSignOffer.offer.assistBonus,
          appearanceFee: pendingSignOffer.offer.clauses.appearanceFee,
          loyaltyBonus: pendingSignOffer.offer.clauses.loyaltyBonus,
          signingFee: pendingSignOffer.offer.signingFee,
          position: (POSITION_NAMES as Record<string, string>)[career.player.position] ?? career.player.position,
        }}
        onDone={handleSigningDone}
        // The 3D signing (Settings → beta), for a move as well as the first contract.
        career={career}
      />
    );
  }

  // The transfer window: every club interested in you, New Star Soccer's
  // way (TransferHub.tsx). The summer only, at the end of the season.
  if (phase === "season-transfer") {
    const interest = withRecall(windowInterest(career, "summer", { step3Promoted: true }), loanRecallOffer(career), career);
    return (
      <TransferHub
        career={career}
        interest={interest}
        onNegotiate={(c) => handleTransferNegotiate(c.offer)}
        onStay={handleStayPut}
        released={interest.leagues.length > 0 && mustMove(career) === "contract"}
      />
    );
  }

  // Talking terms with a club from the list: the same negotiation as a first
  // contract, in a WEEKLY wage (Mikey, 19 Oct 2026: "in the football world,
  // it's done per week"). Season totals were only needed while the haggle
  // rounded to ★100 steps; it now rounds to ★1 under ★100. Walk away and the
  // club is off the list until the next window.
  if (phase === "transfer-request-talk" && talkOffer) {
    const talkDivision = talkOffer.division ?? divisionOf(career);
    return (
      <NegotiationScreen
        mode="selling"
        playerName={`${career.player.firstName} ${career.player.lastName}: terms with ${talkOffer.club}`}
        marketValue={talkOffer.wage}
        counterpartLabel={talkOffer.club}
        counterpartRole="The club"
        kicker="Contract talks"
        wageNow={career.contract.wage}
        note="Every number here is a weekly wage."
        openingKey={`${career.trial?.seed ?? career.player.lastName}|${career.season}|${talkOffer.club}`}
        // Once: a first contract has no haggling, so this is the first time (H2).
        tip={hasSeen(career, "wage-talks-tip") ? undefined : WAGE_TALKS_TIP}
        onDone={(finalWeekly) => {
          const weekly = finalWeekly === null ? null : Math.max(wageFloorFor(talkOffer.club, talkDivision), Math.round(finalWeekly));
          setTalkOffer(null);
          const told = markSeen(career, "wage-talks-tip");
          setCareer(told);
          if (weekly === null) {
            const after = markWalkedAway(told, "summer", talkOffer.club);
            setCareer(after);
            // Must leave and that was the last club: on to the clubs that will always sign you.
            if (mustMove(after)) openTransferWindowOrRoll(after, wonBallonDor);
            else setPhase("season-transfer");
            return;
          }
          setPendingSignOffer({ offer: withAgreedWage(talkOffer, weekly), wasRelegationMove: false });
          setPhase("transfer-signing");
        }}
        // Leo's bug fixes: Settings' Back returns to these talks (the offer
        // stays held), not Home with the window lost.
        onSettings={() => openSettings()}
      />
    );
  }

  if (phase === "relegation-move" && transferOffers.length > 0) {
    return (
      <RelegationMove
        career={career}
        offers={transferOffers}
        onAccept={handleChooseTransfer}
      />
    );
  }

  if (phase === "press" && pressQuestion) {
    return <PressConference question={pressQuestion} onAnswer={handlePressAnswer} />;
  }

  if (phase === "season-reel") {
    return <SeasonReel career={career} onDone={handleReelDone} better={leoUpdateOn("seasonEnd")} />;
  }
  if (phase === "ballon-dor") {
    return <BallonDorNight career={career} next={afterBallonDor} onContinue={handleBallonDorContinue} />;
  }

  if (phase === "dilemma" && currentDilemma) {
    return <DilemmaModal dilemma={currentDilemma} onChoose={handleDilemmaChoose} />;
  }

  if (phase === "contract-renewal") {
    // A club offer is said in the manager's office first when the 3D office
    // look is on (MANAGER_PLAN.md §2); then the talks exactly as before.
    return <ContractInOffice career={career} offerReason={contractOfferReason ?? undefined} onComplete={handleContractComplete} />;
  }

  // The Store (Shop page's big tile, the phone's Store app) — the test area's
  // screen on this career. See components/star/store/CareerStore.tsx.
  // The top HUD on every screen outside the dashboard shell (v0.23, P86:
  // "your energy never leaves").
  // The same top bar (name, age, money) and the same HUD (rating + energy) as
  // the dashboard on every full screen (Harry, 1 Oct 2026: "the pills at the
  // top aren't uniform across every page").
  // v0.24 (P1-22, P1-33, P1-42): each screen's "?" tour opens by itself the
  // first time you are there (a new career only — an old save has seen it all).
  const firstHelp = (screen: HelpScreen) => !!career.unlocks && !hasSeen(career, `help-${screen}`);
  const helpSeen = (screen: HelpScreen) => () => setCareer(c => (c ? markSeen(c, `help-${screen}`) : c));
  const screenHud = (screen: HudScreen, help?: HelpScreen) => (
    <>
      <GameBar career={career} onHome={() => handleNavigate("home")} onSettings={() => openSettings()} onHelp={help ? () => setHelpTour(help === "league" ? leagueTour(divisionOf(career)) : HELP_TOURS[help]) : undefined} />
      <TopHud career={career} screen={screen} onUseCan={handleUseCan} onOpenCans={() => openFromHere("shop-kib")} onCareer={setCareer} passBar={passBar} />
    </>
  );
  // The bottom bar's locks (MainBar.tsx). Relations left the bar (master plan 1,
  // Mikey 22 Oct 2026): while the manager's talk is due, the Phone opens it,
  // even before you own a phone, so the first steps still work.
  // The story order: the gaffer's beat calls you to his office; the Phone stays shut.
  const talkDue = managerTalkDue(career) && !isStory(career);
  const phoneBroken = isOpen(career, "phone") && career.ownedItems.some(o => (o.baseId ?? o.id) === "phone" && o.seasonsLeft === 0);
  const navLocked: Partial<Record<NavTab, string>> | undefined = career.unlocks ? {
    ...(isOpen(career, "league") ? {} : { league: lockHint(career, "league") }),
    ...(isOpen(career, "play") ? {} : { play: lockHint(career, "play") }),
    ...(isOpen(career, "training") ? {} : { skills: lockHint(career, "training") }),
    ...(talkDue || isOpen(career, "phone") ? {} : { media: lockHint(career, "phone") }),
    // A phone lasts two seasons, then you need a new one (Harry, P103); a
    // broken phone locks the Phone until you repair it in Style.
    ...(!talkDue && phoneBroken ? { media: "Your phone broke — repair it in Style" } : {}),
  } : undefined;
  const navTo = (t: NavTab) => ((t === "media" || t === "life") && talkDue ? handleOpenRelationshipGame("boss") : handleNavigate(t));
  /** The same bottom bar on every full screen (League, Shop, Sponsors, Achievements…). */
  /** A full screen with the main bar under it, and room so its last line is never hidden. */
  const withBar = (screen: React.ReactNode, active: NavTab | null = null) => (
    <>{screen}<div aria-hidden className="h-[84px]" />{mainBar(active)}</>
  );
  // "Needs you" (navigation round 1, lib/star/needsYou.ts): badges on the bar
  // and one chip on Home, most urgent first, all from sources that exist.
  // A new app on the phone counts as something to look at (navigation round 1).
  // The bar shows the same numbers on every screen that has it (J4).
  const needsIn = needsInput(career, { seasonOver, phoneUnread: phoneUnread + newAppCount(career), nextFixture: nextFixture ?? null, daysToNext });
  const barNumbers = barBadges(needsIn);
  const mainBarRaw = (active: NavTab | null) => (
    <MainBar activeNav={active} onNavigate={navTo} onHome={() => handleNavigate("home")} locked={navLocked} mediaUnread={phoneUnread > 0} badges={barNumbers} />
  );
  /** The same bar inside the Star Pass (Mikey, 28 Oct 2026): any button shuts the pass, then goes. */
  const passBar = (close: () => void) => (
    <MainBar activeNav={null} onNavigate={(t) => { close(); navTo(t); }} onHome={() => { close(); handleNavigate("home"); }} locked={navLocked} mediaUnread={phoneUnread > 0} badges={barNumbers} />
  );
  const mainBar = (active: NavTab | null) => (
    <div className="fixed inset-x-0 bottom-0 z-40" data-main-bar-fixed>
      <div className="mx-auto w-full max-w-md">{mainBarRaw(active)}</div>
    </div>
  );
  // The league and the fixtures on ONE page, with the live-score bell in the
  // bottom bar (v0.23 W7, P90) — components/star/MatchWeek.tsx. A full screen
  // like the shop: it carries its own HUD and bottom bar.
  if (phase === "league") {
    return (
      <>
        <MatchWeek
          career={career}
          // The "?" sits in the top row, as on every screen (J5). Not while the first-visit pointer is up.
          hud={screenHud("league", career.unlocks && !hasSeen(career, "league-intro") ? undefined : "league")}
          bar={mainBar("league")}
          nextFixture={nextFixture}
          onBack={handleBackToDashboard}
          onPlay={() => handleNavigate("play")}
        />
        {helpTour && <PointerTour forced={!!career?.unlocks?.story} key="help-league" steps={helpTour} onDone={() => setHelpTour(null)} />}
        {career.unlocks && !hasSeen(career, "league-intro") && (
          <PointerTour forced={!!career?.unlocks?.story}
            key="league-screen"
            steps={leagueTour(divisionOf(career))}
            onDone={() => {
              setCareer(c => (c ? recordLeagueVisit(markSeen(c, "league-intro")) : c));
              // v0.25 (game first): the first game opens Achievements, not the League.
              if (!gameFirst(career)) setChainPop({ label: "Complete your first two training sessions", unlocked: "Achievements unlocked" });
            }}
          />
        )}
        {chainPop && <AchievementPop label={chainPop.label} unlocked={chainPop.unlocked} onClose={() => setChainPop(null)} onSeeAll={seeAllAchievements} />}
      </>
    );
  }

  if (phase === "store") {
    return <CareerStore career={career} onChange={setCareer} onBack={handleBackToDashboard} hud={screenHud("shop")} />;
  }

  // Until the garden is yours (your agent gives it to you after season 1, U2), the doors that lead there stay shut.
  const gardenIsYours = appInstalled(career, "garden");
  if (phase === "shop-3d") {
    // Walk the 3D shop (beta): a look round, then "See it in the shop" opens
    // that item in the normal shop to buy it. Nothing is bought in 3D.
    const leaveShopByDoor = () => {
      setShopAtDoor(false);
      if (shopFromStreet) { setShopFromStreet(false); setStreetArrive("shop"); setPhase("street-3d"); return; }
      if (!gardenIsYours) { setActiveNav("home"); setPhase("dashboard"); return; }
      setGardenArrive("shop"); setPhase("garden");
    };
    return (
      <Shop3D
        career={career}
        onTime={(mins) => setCareer((c) => (c ? passTime(c, mins) : c))}
        onMatch={() => handleNavigate("play")}
        atDoor={shopAtDoor}
        onDoor={shopFromStreet || gardenIsYours ? leaveShopByDoor : undefined}
        // walked in (the street, the garden, the fork): Back goes back out where you came from, and says so (sweep fix, 28 Nov 2026)
        backLabel={shopFromStreet ? "Street" : shopAtDoor ? (gardenIsYours ? "Garden" : "Home") : undefined}
        onBack={() => {
          if (shopFromStreet || shopAtDoor) { leaveShopByDoor(); return; }
          setShopAtDoor(false); setActiveNav("home");
          if (shopLookNow === "new") setPhase(lastShowroom.current);
          else { setHomePage(2); setPhase("dashboard"); }
        }}
        onGoToItem={(display, id, level) => {
          const to: StarPhase = display === "boots" ? "shop-boots" : display === "cans" ? "shop-kib" : "shop-lifestyle";
          setShopFocus({ phase: to, id, level });
          const aisle = aisleFor(display, id);
          setMenuStart(aisle === "boots" || aisle === "cans" ? null : aisle);
          // its Back returns to the 3D shop, not Home (3D places audit P7)
          setShopAtDoor(false);
          pushFrom({ phase: "shop-3d", nav: activeNav }, to);
          setPhase(to);
        }}
      />
    );
  }

  if (phase === "shop-kib" || phase === "shop-boots" || phase === "shop-lifestyle") {
    const kind = phase === "shop-kib" ? "kib" : phase === "shop-boots" ? "boots" : "lifestyle";
    lastShowroom.current = phase;
    const shopHelp: HelpScreen = kind === "kib" ? "cans" : kind === "boots" ? "boots" : "style";
    return (
      <>
        {shopLookNow === "new" ? (
          <SwipeBack onBack={() => { if (goBackRemembered()) return; setHomePage(1); setActiveNav("home"); setPhase("dashboard"); }}>
          {/* The menu shop (Harry, 19 Nov 2026, RUL-UI-010: layout B on the navy store blur,
              Fame + Money bars). The old Showroom moves to the 3D phone (RUL-UI-008);
              Sponsors, Casino and Store are phone apps, so the shop has no doors to them. */}
          <MenuShop
            career={career}
            startCat={kind === "kib" ? "cans" : kind === "boots" ? "boots" : menuStart ?? "drip"}
            startItem={shopFocus && shopFocus.phase === phase ? shopFocus : null}
            mainBar={mainBarRaw(null)}
            onBack={() => { if (goBackRemembered()) return; setHomePage(1); setActiveNav("home"); setPhase("dashboard"); }}
            onBuyKib={handleBuyKib}
            onBuyBoot={handleBuyBoot}
            onBuyItem={handleBuyItem}
            onBuyFromBlackMarket={handleBuyFromBlackMarket}
            onUseCan={handleUseCan}
            onHelp={() => setHelpTour(HELP_TOURS[shopHelp])}
            onSettings={(at) => openSettings(at?.cat ? at : undefined)}
          />
          </SwipeBack>
        ) : (
        <Shop
          career={career}
          kind={kind}
          onBack={handleBackToDashboard}
          onBuyKib={handleBuyKib}
          onBuyBoot={handleBuyBoot}
          onBuyItem={handleBuyItem}
          onBuyFromBlackMarket={handleBuyFromBlackMarket}
          hud={screenHud(kind === "lifestyle" ? "style" : "shop", shopHelp)}
          onHome={() => { setHomePage(1); setActiveNav("home"); setPhase("dashboard"); }}
          focus={shopFocus && shopFocus.phase === phase ? shopFocus : null}
        />
        )}
        {helpTour && <PointerTour forced={!!career?.unlocks?.story} key="help-shop" steps={helpTour} onDone={() => setHelpTour(null)} />}
        {/* The story's first Shop visit: the cans, then the boots. */}
        {!helpTour && isStory(career) && shopLookNow === "new" && !hasSeen(career, "story-shop-tour")
          ? <PointerTour forced={!!career?.unlocks?.story} key="story-shop" steps={STORY_SHOP_TOUR} onDone={() => setCareer(c => (c ? ["story-shop-tour", "help-cans", "help-boots"].reduce((a, k) => markSeen(a, k), c) : c))} />
          : !helpTour && firstHelp(shopHelp) && <PointerTour forced={!!career?.unlocks?.story} key={`first-${shopHelp}`} steps={HELP_TOURS[shopHelp]} onDone={helpSeen(shopHelp)} />}
        {/* The phone flashes; one line says what it is (Harry, P102). */}
        {kind === "lifestyle" && !firstHelp(shopHelp) && career.unlocks && !isOpen(career, "phone") && !hasSeen(career, "phone-tip") && (
          <PointerTour forced={!!career?.unlocks?.story}
            key="phone-tip"
            steps={[{ target: "phone-tile", text: "Your phone — messages, social media and an App Store" }]}
            onDone={() => setCareer(c => (c ? markSeen(c, "phone-tip") : c))}
          />
        )}
      </>
    );
  }

  // The packed phone app has no casino at all (Mikey, 5 Nov 2026: "hide the
  // casino only in the app ... anything that allows you to bet"). Any way in
  // that is left lands back home.
  if (PACKED_APP && (phase === "casino-3d" || phase === "casino-menu")) {
    return null; // the effect next to casinoVisitStart sends you home
  }
  if ((phase === "casino-3d" || phase === "casino-menu") && career && casinoBanned(career)) {
    // Step 4 of a casino scandal: the club has locked the doors (casinoScandal.ts).
    const weeks = casinoBanWeeksLeft(career);
    return (
      <div className="min-h-screen bg-[#0b100e] text-white flex flex-col items-center justify-center gap-4 px-6 text-center" data-casino-banned>
        <div className="text-5xl">🚫</div>
        <div className="text-2xl font-black">The club has banned you from the casino</div>
        <div className="text-base font-bold text-white">After the stories in the papers, the doors are locked for {weeks} more week{weeks === 1 ? "" : "s"}.</div>
        <button className="mt-2 rounded-xl bg-emerald-600 px-6 py-3 font-black" onClick={() => { setActiveNav("home"); setPhase("dashboard"); }}>Back home</button>
      </div>
    );
  }

  if ((phase === "casino-3d" || phase === "casino-menu") && career && casinoShut(career)) {
    // Not 18 yet, or no Casino app (card K7): any way in that is left (the drive's fork) stops here.
    return (
      <div className="min-h-screen bg-[#0b100e] text-white flex flex-col items-center justify-center gap-4 px-6 text-center" data-casino-shut>
        <div className="text-5xl">{casinoHere() ? "🔒" : "💻"}</div>
        <div className="text-2xl font-black">{casinoHere() ? "The casino is shut to you" : "The casino is on a computer only"}</div>
        <div className="text-base font-bold text-white">{casinoHere() ? `${casinoShut(career)}.` : "It does not open on a phone."}</div>
        <button className="mt-2 min-h-[44px] rounded-xl bg-emerald-600 px-6 py-3 font-black" onClick={() => { if (goBackRemembered()) return; setActiveNav("home"); setPhase("dashboard"); }}>Back</button>
      </div>
    );
  }

  // The career clock (lib/star/life/clock.ts) in the 3D places: their minutes, and "Go to the match".
  const clockLink = { onTime: (mins: number) => setCareer((c) => (c ? passTime(c, mins) : c)), onMatch: () => handleNavigate("play") };
  if (phase === "casino-3d" || (phase === "casino-menu" && casinoLook === "3d" && casino3dPossible())) {
    // The 3D casino room. Each station opens that one existing game over the
    // room; its doors lead out into the garden at the casino's doors.
    return (
      <Casino3D
        career={career}
        backLabel={backLabelFor(navBackFrom(navStack.current, phase).spot)}
        onBack={() => { if (career) setCareer(endCasinoVisit(career)); if (goBackRemembered()) return; setActiveNav("home"); setPhase("dashboard"); }}
        onDoor={() => { if (career) setCareer(endCasinoVisit(career)); if (!gardenIsYours) { setActiveNav("home"); setPhase("dashboard"); return; } setGardenArrive("casino"); setPhase("garden"); }}
        onBank={handleCasinoBank}
        onTime={clockLink.onTime}
        onMatch={() => { setCareer((c) => (c ? endCasinoVisit(c) : c)); clockLink.onMatch(); }}
        renderGame={(game, done) => game
          ? <Casino hud={screenHud("casino")} bankStart={career.money} career={career} startGame={game} onExit={(bank) => { handleCasinoBank(bank); done(); }} onHorseRace={handleHorseRace} onBuyHorse={handleBuyHorse} onRenameHorse={handleRenameHorse} onPlaceBet={handlePlaceBet} onGoalieGo={handleGoalieGo} />
          : <Casino hud={screenHud("casino")} bankStart={career.money} career={career} onExit={handleCasinoExit} onHorseRace={handleHorseRace} onBuyHorse={handleBuyHorse} onRenameHorse={handleRenameHorse} onPlaceBet={handlePlaceBet} onGoalieGo={handleGoalieGo} />}
      />
    );
  }

  if (phase === "street-3d" && career) {
    // The shopping street (phase 1): the 3D shop, the car showroom, the boutique, the barber.
    const toGardenGate = () => { setStreetArrive("gate"); setGardenArrive("street"); setPhase("garden"); };
    return (
      <Street3D
        career={career}
        arrive={streetArrive}
        onBack={toGardenGate}
        onLeave={toGardenGate}
        {...clockLink}
        onDoor={(id) => {
          const r = streetDoorRoute(id);
          if (r.kind === "phase" && r.phase === "barber-3d") { setStreetArrive(id); setPhase("barber-3d"); return; }
          if (r.kind === "phase") { setStreetArrive(id); setShopFromStreet(true); setShopAtDoor(true); setPhase(r.phase); return; }
          if (r.kind === "menu") { setStreetArrive(id); setMenuStart(r.cat); setActiveNav("home"); pushFrom({ phase: "street-3d", nav: activeNav }, r.phase); setPhase(r.phase); }
        }}
      />
    );
  }

  if (phase === "barber-3d" && career) {
    // The barber's (lib/star/barber.ts): try styles on, pay, a cut; back out onto the street at its door.
    return <Barber3D career={career} onCareer={(c) => setCareer(c)} {...clockLink} {...(navBackFrom(navStack.current, "barber-3d").spot ? { backLabel: "Settings", fromMenu: true } : {})} onBack={() => { if (goBackRemembered()) return; setStreetArrive("barber"); setPhase("street-3d"); }} />;
  }

  if (phase === "gym-3d") {
    // The 3D gym from the Training page its small slow gains are lib/star/gym/effect.ts.
    const backToTraining = () => { setTrainingTab("training"); setActiveNav("skills"); setPhase("skills"); };
    // from the house: its home gym (gym/homeGym.ts), back to the house; the minutes on the career clock
    if (career && gymHome) return <Gym3D career={career} home={gymHome} backLabel={gymBack("home").label} onBack={() => setPhase("home-3d")} onCareer={(c) => setCareer(c)} onTime={(mins) => setCareer((c) => (c ? passTime(c, mins) : c))} />;
    // through the compound's gym door (the drive's setting): Back goes out to the compound, to your car
    if (career && gymFromDrive) return <Gym3D career={career} backLabel="Outside" onBack={() => { setGymFromDrive(false); setDriveStart("compound"); setPhase("drive-3d"); }} onCareer={(c) => setCareer(c)} />;
    if (career) return <Gym3D career={career} onBack={backToTraining} onCareer={(c) => setCareer(c)} />;
  }

  if (phase === "drive-3d" && career) {
    // The drive to training and the real compound (driving phase 2; lib/star/drive3d/careerFlag.ts, off by default).
    return (
      <DriveToTraining
        key={driveStart}
        career={career}
        start={driveStart}
        clip={walkClip === "garden-car" && driveStart === "in" ? () => setWalkClip(null) : undefined}
        onCareer={(c) => setCareer(c)}
        onGym={() => { setGymFromDrive(true); setPhase("gym-3d"); }}
        onDrills={() => { setDrillsFromDrive(true); setPhase("training-3d"); }}
        backLabel={driveFromGarden ? "Garden" : undefined}
        onBack={() => {
          if (driveFromGarden) { setGardenArrive("training"); setPhase("garden"); return; }
          setTrainingTab("training"); setActiveNav("skills"); setPhase("skills");
        }}
        onHighStreet={() => { setGardenArrive("gate"); setStreetArrive("gate"); setPhase("street-3d"); }}
        onFork={(f) => {
          setGardenArrive("gate");
          if (f === "casino" && !PACKED_APP) { setPhase("casino-3d"); return; }
          if (f === "shop") { setShopFromStreet(false); setShopAtDoor(true); setPhase("shop-3d"); return; }
          if (!gardenIsYours) { setActiveNav("home"); setPhase("dashboard"); return; }
          setPhase("garden");
        }}
      />
    );
  }

  if (phase === "training-3d") {
    // The 3D training pitch: Crossbar Challenge (you vs one team-mate), on the
    // real engine. Same reward and cost as the Team game (Woodwork Challenge).
    const backToGate = () => {
      if (drillsFromDrive) { setDrillsFromDrive(false); setDriveStart("compound"); setPhase("drive-3d"); return; }
      setGardenArrive("training"); setPhase("garden");
    };
    if (!career) return <TrainingPitchScreen onBack={backToGate} />;
    return (
      <Training3D
        career={career}
        onExit={backToGate}
        onFinish={(res) => {
          // every 3D drill banks its stars on its skill's ladder (lib/star/drillSkill.ts), like a normal drill
          const trained = res.train ? {
            ...applyLevelResult(career, res.train.skill, res.train.level, res.train.stars).career,
            lastTrainedWeek: { ...career.lastTrainedWeek, [res.train.skill]: career.week },
          } : career;
          const next: CareerState = {
            ...trained,
            energy: Math.max(0, career.energy - TRAINING_ENERGY_COST),
            relationships: { ...career.relationships, team: applyGameGain(career.relationships.team as number, res.gain) },
          };
          // nothing left this week (lib/star/week.ts drillPays): no team points, no garden points
          const updated = res.noPay ? next : markGamePlayed(next, "team");
          checkAndSetAchievements(updated);
          if (res.train) updated.starRating = computeStarRating(updated);
          // garden XP (lib/star/gardenLevels.ts): a drill on the garden's own pitch
          setCareer(spendAction(res.noPay ? updated : addGardenXp(updated, { kind: "drill", stars: res.train?.stars })));
          backToGate();
        }}
      />
    );
  }

  if (phase === "casino-menu") {
    return <Casino hud={screenHud("casino")} bankStart={career.money} career={career} onExit={handleCasinoExit} onHorseRace={handleHorseRace} onBuyHorse={handleBuyHorse} onRenameHorse={handleRenameHorse} onPlaceBet={handlePlaceBet} onGoalieGo={handleGoalieGo} />;
  }

  if (phase === "investments") {
    return (
      <Investments
        career={career}
        hud={screenHud("investments")}
        initialTab={investmentsEntry?.tab}
        initialBoardroomClub={investmentsEntry?.club}
        initialBoardroomSection={investmentsEntry?.section}
        onBack={() => { setInvestmentsEntry(null); handleBackToOwnership(); }}
        onBuyStake={handleBuyStake}
        onSellStake={handleSellStake}
        onTopUpBudget={handleTopUpClubBudget}
        onSignPlayer={handleSignPlayerForOwnedClub}
        onSellPlayer={handleSellPlayerFromOwnedClub}
        onProposeSellVote={handleProposeSellPlayerVote}
        onReplaceManager={handleReplaceManagerForOwnedClub}
        onManagerNegotiationFailed={handleManagerNegotiationFailed}
        onRecommend={handleSubmitRecommendation}
        onSetFormation={handleSetClubFormation}
        onSetOwnedLineup={handleSetOwnedLineup}
        onAppointSelfCaptain={handleAppointSelfCaptain}
        onSetTalisman={handleSetTalisman}
        onTransferSelfTo={handleTransferSelfTo}
        onSetKit={handleSetClubKit}
        onProposeKitVote={handleProposeKitVote}
        onStandForPresident={handleProposePresidentVote}
        onSetPresidentWage={handleSetPresidentWage}
        onMergeClubs={handleMergeClubs}
        onHaveASon={handleHaveASon}
        onAgeUpSon={handleAgeUpSon}
        onPromoteSon={handlePromoteSon}
        onTransferSon={handleTransferSon}
        onRenameStadium={handleRenameStadium}
        onUpgradeStadiumCapacity={handleUpgradeStadiumCapacity}
        onUpgradeTrainingGround={handleUpgradeTrainingGround}
        onUpgradeYouthAcademy={handleUpgradeYouthAcademy}
      />
    );
  }

  if (phase === "sponsors") return (
    <>
      {withBar(<SponsorsScreen career={career} onBack={handleBackToDashboard} act={sponsorActions} hud={screenHud("sponsors")} />)}
      {firstHelp("sponsors") && <PointerTour forced={!!career?.unlocks?.story} key="first-sponsors" steps={HELP_TOURS.sponsors} onDone={helpSeen("sponsors")} />}
      {sponsorNote && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[90] mx-auto w-fit max-w-[90%] rounded-xl border border-amber-300 bg-gray-950 px-4 py-2 text-center text-[13px] font-black text-white shadow-[0_0_18px_rgba(251,191,36,.45)]">{sponsorNote}</div>
      )}
    </>
  );
  if (phase === "sponsor-negotiation") {
    const o = brandsOf(career).offers.find(x => x.id === sponsorNegId);
    if (!o) { setPhase("sponsors"); return null; }
    return (
      <NegotiationScreen
        mode="selling"
        playerName={`${o.brand}: weekly fee`}
        marketValue={Math.round(o.weekly * 1.2)}
        counterpartLabel={o.brand}
        counterpartRole="The sponsor"
        openingKey={`${career.trial?.seed ?? career.player.lastName}|${career.season}|${o.id}`}
        valueLabel="Their offer, a week"
        valueIsTheirOffer
        initialState={{
          marketValue: Math.round(o.weekly * 1.2), mode: "selling", round: 0,
          yourPosition: Math.max(o.weekly + 1, Math.round(o.weekly * 1.25)), theirPosition: o.weekly,
          moodScore: 60, status: "negotiating",
          log: [`${o.brand} open at ${MONEY_SIGN}${o.weekly.toLocaleString()} a week.`],
        }}
        onDone={(weekly) => {
          setCareer(settleNegotiation(career, o.id, weekly));
          noteSponsor(weekly === null ? `${o.brand} walked away.` : `Agreed: ${MONEY_SIGN}${Math.round(weekly).toLocaleString()} a week. Sign it to make it yours.`);
          setSponsorNegId(null);
          setPhase("sponsors");
        }}
      />
    );
  }
  // The first steps' story list leads to each thing (v0.24, P2-69): Go
  // takes you there and that screen's tutorial runs. Shown on the
  // Achievements screen and the Stats page's Achievements tab.
  const goStep = (id: StepGo) => {
    setCareer(c => (c ? markSeen(c, `step-${id}`) : c));
    if (id === "first-two-sessions") handleNavigate("skills");
    else if (id === "first-game") { setHomePage(1); setActiveNav("home"); setPhase("dashboard"); }
    else if (id === "boss-meeting") { if (managerTalkDue(career)) handleOpenRelationshipGame("boss"); else handleNavigate("life"); }
    else if (id === "buy-phone") {
      if (shopLookNow === "new") { openFromHere("shop-lifestyle"); setActiveNav("home"); }
      else { setHomePage(2); setActiveNav("home"); setPhase("dashboard"); }
    }
    else if (id === "sponsors") openFromHere("sponsors");
  };
  if (phase === "achievements") {
    const step = nextStep(career);
    const sponsorsNew = isOpen(career, "sponsors") && !hasSeen(career, "help-sponsors");
    const stepPrompt = step && !hasSeen(career, `step-${step.id}`) ? step.prompt
      : !step && sponsorsNew && !hasSeen(career, "step-sponsors") ? "Sponsors are open" : null;
    return (
      <>
        {withBar(<AchievementsScreen
          career={career}
          onBack={handleBackToDashboard}
          top={career.unlocks ? <UnlockChallenges career={career} onGo={goStep} /> : undefined}
        />)}
        {career.unlocks && (firstHelp("achievements")
          ? <PointerTour forced={!!career?.unlocks?.story} key="first-achievements" steps={HELP_TOURS.achievements} onDone={helpSeen("achievements")} />
          : stepPrompt && <PointerTour forced={!!career?.unlocks?.story} key={`step-${step?.id ?? "sponsors"}`} steps={stepTour(stepPrompt)} onDone={() => {}} />)}
      </>
    );
  }
  if (phase === "trophies") return withBar(<TrophiesScreen trophies={career.trophies} ballonDors={career.ballonDorWins} awards={career.awards} onBack={handleBackToDashboard} />);
  // Sponsors stay shut until your first offer (v0.25): every way in says how they open.
  const openHub = (ph: StarPhase, from?: NavSpot) => {
    if (ph === "sponsors" && !isOpen(career, "sponsors")) {
      showLock(`Sponsors open with your first offer. ${LOCK_HINT.sponsors}.`);
      return;
    }
    // Back goes back (navigation round 1): remember where it was opened from.
    if (from) pushFrom(from, ph);
    setPhase(ph);
  };
  const FROM_PHONE: NavSpot = { phase: "media", nav: "media" };
  const FROM_PHONE_RELATIONS: NavSpot = { ...FROM_PHONE, phoneApp: "relationships" };
  // The phone: flat (as before), or on the glass of the 3D phone (`glass`, HousePhone.tsx).
  const phoneApp = (glass?: PhoneGlass) => (
    <PhoneHome
      career={career}
      onToggleLike={handleToggleLike}
      onVote={handleVote}
      onLeave={(ph, app) => (ph === "relations" ? navTo("life") : openHub(ph, app ? { ...FROM_PHONE, phoneApp: app } : FROM_PHONE))}
      // Relationships open inside the phone, like Squad (Mikey's playtest, 24 Oct 2026).
      relations={<RelationsPage career={career} onPlayRelationshipGame={(k) => { pushFrom(FROM_PHONE_RELATIONS, "relationship-game"); handleOpenRelationshipGame(k); }} onRest={handleRest} onOpen={(ph) => openHub(ph, FROM_PHONE_RELATIONS)} />}
      startApp={phoneStart}
      relationsIntro={career.unlocks && !hasSeen(career, "help-relations")
        ? <PointerTour forced={!!career.unlocks.story} key="phone-relations" steps={[{ target: "phone-relations", text: HELP_TOURS.relations[0].text }]} onDone={() => setCareer(c => (c ? markSeen(c, "help-relations") : c))} />
        : undefined}
      hallChase={hallChaseLine(career, hallRecords)?.text ?? null}
      onClose={() => (phoneFromGarden ? setPhase("garden") : handleNavigate("home"))}
      installed={career.unlocks ? (id) => appInstalled(career, id) : undefined}
      onInstall={(id) => setCareer(c => (c ? installApp(c, id) : c))}
      isNew={(id) => appIsNew(career, id)}
      onOpened={(id) => setCareer(c => (c ? markAppOpened(c, id) : c))}
      {...glass}
      // Every app works inside the phone, flat or 3D (components/star/PhoneApps.tsx; K6), with these same handlers.
      apps={{ sponsors: sponsorActions, onBuyKib: handleBuyKib, onUseCan: handleUseCan, onCareer: setCareer }}
    />
  );
  // The 3D phone (RUL-UI-008): the Phone tab opens it in your hand, your 3D house behind
  // (HousePhone.tsx), wherever 3D runs; the first visit keeps the flat phone for its tour.
  const phone3dUp = phase === "media" && activeNav === "media" && hasSeen(career, "help-phone") && phone3dCan();
  // The Phone pill in a 3D place ALWAYS shows and ALWAYS opens the phone, never the boss talk (Harry,
  // 27 Nov 2026: "I should be able to pull up the phone again after putting it down"). Not unlocked
  // yet, or broken: the one line why.
  const phoneFrom3d = () => (!isOpen(career, "phone") ? showLock(lockHint(career, "phone")) : phoneBroken ? showLock("Your phone broke — repair it in Style") : handleNavigate("media"));
  if (phase === "garden") {
    return (
      <Garden3D
        career={career}
        arrive={gardenArrive}
        backLabel={backLabelFor(navBackFrom(navStack.current, "garden").spot)}
        onBack={() => { setGardenArrive("gate"); handleBackToDashboard(); }}
        onShop={() => { setGardenArrive("gate"); setShopFromStreet(false); setShopAtDoor(true); setPhase("shop-3d"); }}
        onStreet={() => { setGardenArrive("gate"); setStreetArrive("gate"); setPhase("street-3d"); }}
        // The packed phone app has no casino: its doors stay shut (Mikey, 5 Nov 2026).
        onCasino={PACKED_APP || casinoShut(career) ? undefined : () => { setGardenArrive("casino"); pushFrom({ phase: "garden", nav: activeNav }, "casino-3d"); setPhase("casino-3d"); }}
        casinoNote={PACKED_APP ? null : casinoShut(career)}
        // the training gate: the drive to training while its setting is on (lib/star/drive3d/careerFlag.ts), else the pitch
        onTraining={() => { setGardenArrive("gate"); if (driveToTrainingOn()) { setWalkClip(transitionsOn() ? "garden-car" : null); setDriveStart("in"); setDriveFromGarden(true); setPhase("drive-3d"); } else setPhase("training-3d"); }}
        onHouse={HOME3D_IN_CAREER ? () => { setGardenArrive("gate"); setHomeFromGarden(true); setWalkClip(transitionsOn() ? "front-door" : null); setPhase("home-3d"); } : undefined}
        onPhone={phoneFrom3d && (() => { if (isOpen(career, "phone") && !phoneBroken) { setGardenArrive("gate"); setPhoneFromGarden(true); } phoneFrom3d(); })}
        {...clockLink}
        // garden levels (only while their setting is on): a ride's horse energy, laps and best times
        onRide={(r) => setCareer((c) => (c ? applyRide(c, r) : c))}
      />
    );
  }
  if (phase === "home-3d" || phone3dUp) {
    // Your house in 3D: change clothes at the wardrobe (saved on the career), the trophy cabinet, your cars.
    // The 3D phone is the same screen (one house, never reloaded): up in the Phone tab, put away into the house.
    const toGarden = () => { setHomeFromGarden(false); setGardenArrive("house"); setPhase("garden"); };
    return (
      <>
      <HousePhone
        career={career}
        up={phone3dUp}
        phone={phoneApp}
        house={{
          backLabel: houseBack(homeFromGarden).label,
          onBack: homeFromGarden ? toGarden : () => { setHomeFromGarden(false); handleBackToDashboard(); },
          onDoor: gardenIsYours ? toGarden : undefined,
          onOutfit: (choice) => setCareer((c) => (c ? withOutfit(c, choice) : c)),
          // "come round?" texted to a team-mate: saved on the clock; the house plans him in (life/dayPlan.ts)
          onInvite: (mateId, day, minute) => setCareer((c) => (c ? withInvite(c, day, mateId, minute).career : c)),
          // a thing used in the house: its time on the clock, its energy/mood within the day's caps (life/houseActs.ts)
          onUse: (thing, e) => setCareer((c) => (c ? applyThing(c, thing, e).career : c)),
          // the night: the week's Rest (once a gap) and the clock to 07:00 next morning
          onSleep: () => setCareer((c) => (c ? sleepClock(c) : c)),
          // the home gym (gym/homeGym.ts): the gym of this house's level, back to the house after
          onGym: (tier) => { setGymHome(tier); setPhase("gym-3d"); },
          // the bathroom mirror's Shave / Trim beard / Tidy hair (lib/star/barber.ts applyMirror): free, 10 minutes
          onHair: (act) => setCareer((c) => (c ? applyMirror(c, act, yourToonHead(c.player)).career : c)),
          ...clockLink,
        }}
        onHome={() => handleNavigate("home")}
        outside={phoneFromGarden}
        onPutAway={() => setPhase(phoneFromGarden ? "garden" : "home-3d")}
        onPhone={phoneFrom3d}
        notice={lockNote ?? sponsorNote}
      />
      {walkClip === "front-door" && career && <TransitionClip career={career} kind="front-door" onDone={() => setWalkClip(null)} />}
      </>
    );
  }
  // Back to where it was opened from: Relationships, Home or Ownership (K9).
  if (phase === "reputation") return <ReputationScreen career={career} onBack={handleBackToDashboard} />;

  if (phase === "ownership") {
    return (
      <OwnershipScreen
        career={career}
        hud={screenHud("investments")}
        onBack={handleBackToDashboard}
        onReputation={() => openHub("reputation", { phase: "ownership", nav: activeNav })}
        onRuleBook={() => setPhase("rule-book")}
        onOpenMarket={() => { setInvestmentsEntry({ tab: "market" }); setPhase("investments"); }}
        onOpenBoardroom={club => { setInvestmentsEntry({ tab: "boardroom", club }); setPhase("investments"); }}
      />
    );
  }

  if (phase === "rule-book") {
    return (
      <RuleBookScreen
        career={career} onBack={handleBackToOwnership}
        onInvest={handleInvestInfluence} onProposeChange={handleProposeRuleChange}
        onForceClubIntoPremierLeague={handleForceClubIntoPremierLeague}
        onCreateCompetition={handleCreateCompetition}
        onStandForBodyPresidency={handleProposeBodyPresidency}
      />
    );
  }

  if (phase === "vote-ceremony" && pendingVote) {
    const canOverrule = pendingVote.kind === "kit" ? false
      : pendingVote.kind === "ruleChange" ? canOverruleRuleVote(career, pendingVote.proposal.body)
      : pendingVote.kind === "bodyPresidency" ? canOverrulePresidencyVote(career, pendingVote.proposal.body)
      : canOverruleClubVote(career, pendingVote.proposal.club);
    return (
      <VoteCeremony
        tally={pendingVote.proposal.tally}
        scope={pendingVote.kind === "kit" ? "fans" : (pendingVote.kind === "ruleChange" || pendingVote.kind === "bodyPresidency") ? "governing-body" : "boardroom"}
        successOptionId={pendingVote.kind === "kit" ? (pendingVote.proposal.favor === "b" ? "b" : pendingVote.proposal.favor === "a" ? "a" : undefined) : "yes"}
        canOverrule={canOverrule}
        overruleCost={OVERRULE_REPUTATION_COST}
        onDone={handleVoteDone}
      />
    );
  }

  if (phase === "settings") {
    return (
      <>
      {helpTour && <PointerTour forced={!!career?.unlocks?.story} key="help-settings" steps={helpTour} onDone={() => setHelpTour(null)} />}
      {!helpTour && firstHelp("settings") && <PointerTour forced={!!career?.unlocks?.story} key="first-settings" steps={HELP_TOURS.settings} onDone={helpSeen("settings")} />}
      <SettingsScreen
        career={career}
        onBack={settingsFromTitle ? handleExitToTitle : handleBackFromSettings}
        onExitToTitle={handleExitToTitle}
        onSkip={withGodMode(handleDevSkip, markGod)}
        onAddMoney={withGodMode(handleAddMoney, markGod)}
        onAddCoins={withGodMode(handleAddCoins, markGod)}
        onSetCaptain={withGodMode(handleSetCaptain, markGod)}
        onSetReputation={withGodMode(handleSetReputation, markGod)}
        onSetFame={withGodMode(handleSetFame, markGod)}
        onMaxSkills={withGodMode(handleMaxSkills, markGod)}
        onUnlockTraining={withGodMode(handleUnlockTraining, markGod)}
        onSetHappiness={withGodMode(handleSetHappiness, markGod)}
        onSwitchClub={withGodMode(handleSwitchClub, markGod)}
        devTeam={{
          onMoveToClub: withGodMode(handleMoveToClub, markGod),
          onAddPlayer: withGodMode(handleDevAddPlayer, markGod),
          onRemovePlayer: withGodMode(handleDevRemovePlayer, markGod),
          onSetPlayerStart: withGodMode(handleDevSetStart, markGod),
        }}
        onSetPortrait={handleSetPortrait}
        onSetLook3d={handleSetLook3d}
        onOpenBarber={career && hasClub(career) && !appLock(career, "garden") ? () => { pushFrom({ phase: "settings", nav: activeNav }, "barber-3d"); setPhase("barber-3d"); } : undefined}
        onWatchReplay={handleWatchReplay}
        onSaveReplay={handleSaveReplay}
        onDeleteSavedReplay={handleDeleteSavedReplay}
        onRefreshPhotos={handleRefreshPhotos}
        onOpenFaceEditor={() => setPhase("face-editor")}
        onOpenFakeFaceEditor={() => setPhase("fake-face-editor")}
        saves={listSaveSlots(scopeRef.current)}
        activeSlot={activeSlot}
        onSwitchSave={handleSwitchSave}
        onCareers={() => setCareersOpen("play")}
        onStartNewInSlot={handleStartNewInSlot}
        onDeleteSave={handleDeleteSave}
        moveSaves={{ scope: scopeRef.current, onImported: handleImportedSaves }}
        onRestoredSave={handleRestoredSave}
        onSavesChanged={() => bumpSaves(v => v + 1)}
        immersiveActive={immersive.active}
        onToggleImmersive={immersive.toggle}
        fullscreenSupport={immersive.support}
        onSetPenaltyRunup={handleSetPenaltyRunup}
        onSetFreeKickRunup={handleSetFreeKickRunup}
        onExitCareer={handleExit}
        hud={screenHud("settings", "settings")}
      />
      </>
    );
  }
  if (phase === "face-editor") {
    return <FaceEditorScreen career={career} onBack={() => setPhase("settings")} />;
  }
  if (phase === "fake-face-editor") {
    return <FakeFaceEditorScreen career={career} onBack={() => setPhase("settings")} />;
  }
  if (phase === "advert-shoot") {
    const deal = brandsOf(career).deals.find((d) => d.id === advertDealId);
    if (!deal) { setPhase("sponsors"); return null; }
    return (
      <AdvertShoot
        deal={deal}
        onFinish={(res) => {
          setCareer(spendAction(markGamePlayed(changeDealHappiness(career, deal.id, res.gain), "advert")));
          setAdvertDealId(null);
          setPhase("sponsors");
        }}
        onCancel={() => { setAdvertDealId(null); setPhase("sponsors"); }}
      />
    );
  }
  if (phase === "relationship-game" && relationshipGameKind) {
    const currentValue = relationshipGameKind === "happiness"
      ? career.happiness
      : (career.relationships[relationshipGameKind] as number);
    void currentValue;
    return (
      <RelationshipGame
        kind={relationshipGameKind}
        career={career}
        onFinish={handleRelationshipGameComplete}
        onCancel={() => {
          setRelationshipGameKind(null);
          if (goBackRemembered()) return;
          // Relations still locked: the boss meeting was opened from Achievements.
          if (!isOpen(career, "relations")) { if (gameFirst(career)) { setActiveNav("home"); setPhase("dashboard"); } else setPhase("achievements"); return; }
          setActiveNav("skills"); setTrainingTab("life"); setPhase("skills");
        }}
      />
    );
  }

  // Pre-match confirmation — the match-day screen (components/star/MatchdayScreen.tsx),
  // including the team-sheet step before kick-off.
  if (phase === "pre-match" && nextFixture) {
    // v0.23 (P91/P93): no match-day page. Play → (a prompt only if energy is
    // low) → the line-up animation → the match. components/star/LineupIntro.tsx.
    return (
      <LineupIntro
        career={career}
        nextFixture={nextFixture}
        preMatchEnergy={preMatchEnergy}
        preMatchSelection={preMatchSelection}
        playAs={playAs}
        onPlayAs={setPlayAs}
        onBack={handleBackToDashboard}
        onPlayMatch={handlePlayMatch}
        onWatchFromStands={handleWatchFromStands}
        onSimMatch={handleSimMatch}
        onUseCan={handleUseCan}
        onBuyAndUseCan={handleBuyAndUseCan}
        onBenchMomentSeen={(key) => setCareer(c => (c ? { ...c, benchMomentSeen: key } : c))}
      />
    );
  }

  // ── A career with no club can never reach the club dashboard ──
  //
  // The belt to `handleBackFromSettings`'s braces, and the reason it is here
  // rather than only there: everything below this line is a club — a league
  // table, a fixture list, a squad, a shop, a manager — and the "season over"
  // check passes trivially on an empty fixture list, so a clubless career that
  // arrives here by ANY route (a stale saved phase pointer, a future screen
  // wired to `handleBackToDashboard` without thinking about it) is offered
  // "End of Season 🏆" and can run the awards and season-advance flow on a
  // career with no league. The trial and free-agent phases are handled well
  // above this; anything else that gets here is a routing bug, and this is
  // where it stops being a corrupted save.
  if (!hasClub(career)) {
    return (
      <FreeAgentShell
        career={career}
        onCareer={next => setCareer(next)}
        onTrial={career.trial && !trialComplete(career.trial)
          ? () => setPhase("trial-stages")
          : undefined}
        onSettings={() => openSettings()}
      />
    );
  }

  // Swipe home screens: only ever the dashboard and the training phase, which
  // are its middle/left and right screens.
  // PROTOTYPE (home-screen proto): the swipe pages are Stats · Home · Shop,
  // and Training / Relationships are their own bottom-bar screens.
  const swipeActive = phase === "dashboard";
  // Which screen the "?" is on, and the one pointer tour running right now.
  const helpScreen: HelpScreen | null = swipeActive ? (homePage === 0 ? "stats" : homePage === 1 ? "home" : "shop")
    : phase === "skills" ? (trainingTab === "life" ? "relations" : "training")
    : phase === "media" && activeNav === "media" ? "phone" : null;
  const FROM_RELATIONS: NavSpot = { phase: "skills", nav: "life", trainingTab: "life" };
  const FROM_SHOP_PAGE: NavSpot = { phase: "dashboard", nav: "home", homePage: 2 };
  const played1 = career.fixtures.some(f => f.played);
  // ── One pop-up at a time (lib/star/homeQueue.ts, J6 + K24) ──
  // Each thing below says only whether it is WAITING; `turn` is the one that shows.
  const onHomePage = swipeActive && homePage === 1;
  const early = earlyDays(career);
  // v0.24: something just opened — say so on Home (Harry: "the moment ANY
  // feature unlocks … it is announced"). After the first matches, one a week.
  const announce = early ? pendingAnnouncements(career) : pendingAnnouncements(career).slice(0, 1);
  // A word from the manager about set pieces: once, after your first match
  // (lib/star/setPieceTalk.ts).
  const setPieceChat = onHomePage && !pendingSignOffer
    // Your club manager does not stop you on the way to an England game.
    && nextFixture?.kind !== "international"
    ? setPieceTalkDue(career) : null;
  const step = nextStep(career);
  const needList = needsYou(needsIn);
  const needGo: Record<NeedId, () => void> = {
    "season-end": handleSeasonEnd,
    "youth-week": () => setPhase("youth"),
    "boss-talk": () => handleOpenRelationshipGame("boss"),
    "sponsor-offers": () => openHub("sponsors"),
    "training": () => handleNavigate("skills"),
    "phone": () => handleNavigate("media"),
    "match-today": () => handleNavigate("play"),
  };
  const onTraining = phase === "skills" && trainingTab === "training";
  const onRelations = phase === "skills" && trainingTab === "life";
  const tour: { key: string; steps: TourStep[]; skippable?: boolean; onDone: () => void } | null = (() => {
    if (helpTour) return { key: "help", steps: helpTour, onDone: () => setHelpTour(null) };
    if (!career.unlocks) return null;
    const onHome = swipeActive && homePage === 1;
    const seen = (...keys: string[]) => () => setCareer(c => (c ? keys.reduce((acc, k) => markSeen(acc, k), c) : c));
    // v0.25: energy explained here, at the very start; then "You've got a game
    // today" (game first) — no Skip, so Play is never missed.
    // The story: the team-mate's boots come first, then the welcome pointer.
    if (onHome && !hasSeen(career, "tutorial") && (!isStory(career) || hasSeen(career, "beat-boots"))) return { key: "welcome", steps: welcomeTour(gameFirst(career), bugFixesOn && nextFixture ? daysToNext(career, nextFixture) : 0, isStory(career)), skippable: !gameFirst(career), onDone: seen("tutorial", "help-home", "play-tip") };
    // The story's training day: the pointer walks you through Power, then Technique.
    if (onTraining && trainingDayOn(career)) {
      const left = trainingDayLeft(career);
      return { key: `day-${left[0]}`, steps: [{ ...trainingDayTour(left[0], left.length, TRAINING_DAY.length)[0], text: "" }], onDone: seen("help-training") };
    }
    // Both drills done: the finger on Home, where the club shop's offer waits.
    if (onTraining && isStory(career) && hasSeen(career, "beat-training") && trainingDayLeft(career).length === 0 && !hasSeen(career, "beat-candeal")) {
      return { key: "day-done", steps: [{ target: "home", text: "", press: true }], onDone: () => {} };
    }
    // Training (P2-56, P2-63, P2-65): what it is, each drill, then Power.
    if (onTraining && !hasSeen(career, "help-training")) return { key: "training", steps: TRAINING_TOUR, onDone: seen("help-training") };
    if (onTraining && !gameFirst(career) && career.unlocks.drills === 1 && !hasSeen(career, "drill1-msg")) return { key: "one-more", steps: ONE_MORE_DRILL_TOUR, onDone: seen("drill1-msg") };
    if ((onTraining || swipeActive) && drillMessageDue(career)) return { key: "league-open", steps: onTraining ? LEAGUE_TOUR : LEAGUE_TOUR.slice(1), onDone: seen("drills-msg") };
    // The League's first-visit pointer lives on the League page itself (it
    // returns early, above).
    if (onHome && hasSeen(career, "league-intro") && !hasSeen(career, "play-tip") && !played1 && isOpen(career, "play")) {
      return { key: "first-game", steps: FIRST_GAME_TOUR, onDone: seen("play-tip") };
    }
    // After the first game: "Time to meet your boss", and where to tap (P2-86, P2-87).
    // v0.25 (game first): "Your manager wants a word" — the talk opens Relations.
    if (onHome && step?.id === "boss-meeting" && (isOpen(career, "relations") || managerTalkDue(career)) && !hasSeen(career, "boss-prompt")) {
      return { key: "boss", steps: bossTour(gameFirst(career)), onDone: seen("boss-prompt") };
    }
    // Relations, the first time: its bars, then the boss meeting.
    const bossNow = step?.id === "boss-meeting" && canAct(career);
    if (onRelations && !hasSeen(career, "help-relations")) {
      // v0.25.1: what the page is and what the bars do, then (training next) "Tap Training".
      return { key: "relations", steps: bossNow ? [...HELP_TOURS.relations, ...BOSS_MEETING_TOUR] : relationsTour(gameFirst(career) && step?.id === "first-two-sessions"), onDone: seen("help-relations", ...(bossNow ? ["boss-tour"] : [])) };
    }
    if (onRelations && bossNow && !hasSeen(career, "boss-tour")) return { key: "boss-meeting", steps: BOSS_MEETING_TOUR, onDone: seen("boss-tour") };
    // The boss met: the Shop, and the phone in it.
    // v0.25: never a step that silently does not work. Short of money, the
    // tour says what the phone costs and how much more you need (no tap);
    // once you can pay, the usual tour takes you to it.
    if (swipeActive && step?.id === "buy-phone" && isOpen(career, "shop")) {
      const canBuy = phoneShortfall(career) === 0;
      const steps = shopTour(phoneStepLine(career), canBuy);
      if (canBuy && !hasSeen(career, "shop-intro")) {
        return { key: "shop", steps: homePage === 2 ? steps.slice(1) : steps, onDone: seen("shop-intro", ...(homePage === 2 ? ["help-shop"] : [])) };
      }
      if (!canBuy && !hasSeen(career, "shop-intro") && !hasSeen(career, "phone-short")) {
        return { key: "shop-short", steps, onDone: seen("phone-short") };
      }
    }
    if (onHome && isOpen(career, "phone") && career.achievements.includes("buy-phone") && !hasSeen(career, "phone-tour")) {
      return { key: "phone-open", steps: PHONE_TOUR, onDone: seen("phone-tour") };
    }
    // Every other screen's own tour, the first time (P1-42).
    if (swipeActive && homePage === 0 && isOpen(career, "stats") && !hasSeen(career, "help-stats")) return { key: "first-stats", steps: HELP_TOURS.stats, onDone: seen("help-stats") };
    if (swipeActive && homePage === 2 && isOpen(career, "shop") && !hasSeen(career, "help-shop")) return { key: "first-shop", steps: HELP_TOURS.shop, onDone: seen("help-shop") };
    if (phase === "media" && activeNav === "media" && !hasSeen(career, "help-phone")) return { key: "first-phone", steps: HELP_TOURS.phone, onDone: seen("help-phone") };
    return null;
  })();
  // The first hour as a story (lib/star/story.ts): a person brings the next
  // thing in, on Home, when nothing else is showing.
  const beatDue: Beat | null = onHomePage && !starPassOpen ? storyBeat(career, starsNow(career)) : null;
  // A move that just opened (lib/star/mechanics.ts): its guide, once, on Home,
  // after any story beat.
  const mechDue: Mechanic | null = onHomePage && !starPassOpen ? mechanicGuideDue(career) : null;
  // The manager's last warning, or that you are dropped (card K15); the free garden once season 1 is over (card K7).
  const youthDue = onHomePage ? youthNotice(career) : null;
  const gardenDue = onHomePage && gardenGiftDue(career);
  // The Star Pass is open over Home: everything but the pointer waits until it shuts.
  const waits = !(starPassOpen && onHomePage);
  // (Nothing shows until we know whether a match was left half way: that comes first.)
  const turn = popTurnRef.current = swipeActive && matchLeft === null ? null : nextPop({
    help: helpTour && "help",
    match: swipeActive && matchLeft && "match",
    dugout: swipeActive && waits && !dugoutPlain && career.managerNews,
    youth: waits && youthDue,
    captain: swipeActive && waits && !career.managerNews && captainMomentDue(career) && "captain",
    setpiece: waits && setPieceChat?.duties.join(),
    chain: waits && chainPop?.label,
    star: waits && newStar !== null && String(newStar),
    potm: waits && potmWin && "potm",
    earned: waits && earnPops[0]?.id,
    achievement: waits && !!offMatchAch?.items.length && "achievements",
    opening: onHomePage && waits && openingNews(openings),
    // The rest days' energy, after a match (P2-82, EnergyBackToast.tsx).
    energy: onHomePage && waits && energyBack !== null && energyBack > 0 && "energy",
    tour: waits && !helpTour && tour?.key,
    beat: beatDue && newThingDue(career, beatDue) && beatDue,
    garden: waits && gardenDue && newThingDue(career) && "garden",
    opened: onHomePage && waits && announce.length > 0 && newThingDue(career) && announce.join(),
    mechanic: mechDue && newThingDue(career) && mechDue,
    news: swipeActive && waits && newsQueue[0]?.headline,
  }, early, popTurnRef.current);
  const up = turn?.pop ?? null;
  const beat = up === "beat" ? beatDue : null;
  const mechGuide = up === "mechanic" ? mechDue : null;
  // Who stands behind the story card, and the day he means ("First game on Saturday?").
  const beatWho = beat ? beatText(career, beat).person : undefined;
  const nextMatchDay = nextFixture ? fixtureWeekday(career.player.startYear, career.season, nextFixture.week, nextFixture.kind, divisionOf(career)) : undefined;
  const goBeat = (b: Beat) => {
    setCareer(c => (c ? markNewThing(ackBeat(c, b)) : c));
    const point = (target: string, text: string) => setHelpTour([{ target, text, press: true }]);
    // Pointers with no words: the finger and the glow say it (Mikey's playtest, 24 Oct 2026).
    if (b === "boss") handleOpenRelationshipGame("boss");
    else if (b === "training") point("nav-training", "");
    else if (b === "starpass") point("rating", "");
    // A can you can drink now: the finger shows where (Mikey, 11 Nov 2026: after buying the
    // half-price can, show how to use it). At full energy there is nothing to drink it for.
    else if ((b === "can" || b === "candeal") && (career?.energy ?? 100) < 100) point("can-use-basic", "");
    // The phone is yours now: the finger points at it, you open it.
    else if (b === "phone") point("nav-phone", "");
    else if (b === "shop") { setActiveNav("home"); setPhase(shopLookNow === "new" ? "shop-kib" : "dashboard"); if (shopLookNow !== "new") setHomePage(2); }
    // "Got it", then the finger on the words that lead to your card.
    // Swipe right to your card, the main way; a tap on the words works too
    // (Mikey's phone test, 17 Nov 2026).
    else if (b === "stats") setHelpTour([{ target: "tab-0", text: "", press: true, swipe: "right" }]);
    // The offer is in your messages: the phone, then Messages, then the offer.
    else if (b === "sponsor") {
      handleNavigate("media");
      setHelpTour([
        { target: "app-messages", text: "Your agent sent the offer. Tap Messages", press: true },
        { target: "msg-sponsors", text: "Tap the offer to see it", press: true },
      ]);
    }
  };
  // First steps done: "Do you want to switch this to League as a shortcut?" (P2-89).
  const askSlot = onHomePage && up === null && slotQuestionDue(career);
  const trainingBody = (
        <div>
          {trainingTab === "training" ? (
            <SkillsScreen career={career} onTrain={handleTrain} onGym={() => { setGymHome(null); setPhase("gym-3d"); }} onCareer={(c) => setCareer(c)} onDrive={driveToTrainingOn() ? () => { setDriveFromGarden(false); setDriveStart("in"); setPhase("drive-3d"); } : undefined} />
          ) : (
            <RelationsPage
              career={career}
              onPlayRelationshipGame={handleOpenRelationshipGame}
              onRest={handleRest}
              onOpen={(ph) => openHub(ph, FROM_RELATIONS)}
            />
          )}
        </div>
  );

  // Today's goal, in place of Home while it is open: its film and its chance get the whole phone.
  if (dailyOpen && phase === "dashboard") {
    return (
      <DailyGoal
        dailyGoalDay={career.dailyGoalDay}
        onClaim={(claim) => setCareer(c => (c ? claim(c) : c))}
        onClose={() => setDailyOpen(false)}
      />
    );
  }

  return (
    <PitchScope on={phase === "skills" && trainingTab === "training" && wearsOld("training")}>
    <DashboardShell
      career={career}
      onExit={handleExit}
      // v0.25: after the first game, Relations goes straight into the manager's talk.
      onNavigate={navTo}
      onSettings={() => openSettings()}
      activeNav={phase === "skills" ? (trainingTab === "life" ? "life" : "skills") : activeNav}
      // A red dot while something on the phone is unread; it clears once you
      // have opened it (lib/star/phoneUnread.ts; Harry, P89).
      mediaUnread={phoneUnread > 0}
      badges={barNumbers}
      nextMatchLabel={nextMatchLabel}
      nextMatchDate={nextMatchDate ?? undefined}
      fullBleed={phase === "media" && activeNav === "media"}
      compact={swipeActive || phase === "skills"}
      swipe={swipeActive}
      onHelp={helpScreen ? () => setHelpTour(HELP_TOURS[helpScreen]) : undefined}
      hud={
        // The top HUD (v0.23): the cells change with the screen; energy is
        // always there, with its can (USE, or BUY into the cans shop).
        <TopHud
          career={career}
          screen={((): HudScreen => {
            if (swipeActive) return homePage === 0 ? "stats" : homePage === 1 ? "home" : "shop";
            if (phase === "skills") return trainingTab === "life" ? "relations" : "training";
            if (phase === "media" && activeNav === "media") return "phone"; // Level + Money (RUL-UI-009)
            return "other";
          })()}
          onUseCan={handleUseCan}
          onOpenCans={() => openFromHere("shop-kib")}
          onCareer={setCareer}
          onStarPass={setStarPassOpen}
          passBar={passBar}
        />
      }
      // The house always means Home (navigation round 1, Harry's answer 16,
      // 21 Oct 2026): dimmed and inert on Home itself; the main menu is
      // Settings → "⌂ Main menu". Was: on Home it opened the main menu
      // (Mikey, 28 Sep 2026); anywhere else it goes Home (Mikey, 29 Sep 2026).
      onHome={() => { if (!(swipeActive && homePage === 1)) handleNavigate("home"); }}
      atHome={swipeActive && homePage === 1}
      locked={navLocked}
    >
      {/* ── The pointer tutorial (PointerTour.tsx, lib/star/tours.ts): one
          tour at a time, in order, pointing at the real screen. ── */}
      {tour && (up === "help" || up === "tour") && <PointerTour forced={!!career?.unlocks?.story} key={tour.key} steps={tour.steps} skippable={tour.skippable} onDone={tour.onDone} />}
      <PaidThings career={career} setCareer={setCareer} atHome={hydrated && !titleOpen && phase === "dashboard"} say={showLock} />
      {onHomePage && early && matchLeft === null && newsQueue.length > 0 && <NewsCover />}
      {up === "news" && newsQueue.length > 0 && (
        <BreakingNews key={newsQueue[0].headline} news={newsQueue[0]} career={career} onClose={() => setNewsQueue(q => q.slice(1))} />
      )}
      {up === "setpiece" && setPieceChat && (
        <ManagerChat
          key={setPieceChat.duties.join()}
          name={career.manager?.name || loadLineup(career.player.club)?.manager || "The manager"}
          lines={setPieceChat.lines}
          person={storyPersonLook(career, "gaffer")}
          onDone={() => setCareer(c => (c ? markSetPieceTold(c, setPieceChat.duties) : c))}
        />
      )}
      {/* Something opened: say what, then lead to it through Achievements (v0.24). */}
      {up === "opened" && (
        <UnlockPop
          key={announce.join()}
          features={announce}
          onSeeAll={() => { setCareer(c => (c ? markNewThing(markAnnounced(c, announce)) : c)); seeAllAchievements(); }}
          onClose={() => setCareer(c => (c ? markNewThing(markAnnounced(c, announce)) : c))}
        />
      )}
      {beat && <StoryBeatPop key={beat} text={beatText(career, beat, nextMatchDay)} person={beatWho ? storyPersonLook(career, beatWho) : null} onGo={() => goBeat(beat)} />}
      {up === "youth" && youthDue && <YouthNotice key={youthDue} career={career} kind={youthDue} onGo={() => { setCareer(c => (c ? noticeTold(c) : c)); if (youthDue === "dropped") setPhase("youth"); }} />}
      {up === "garden" && <StoryBeatPop key="garden-gift" text={gardenGiftText(career)} person={storyPersonLook(career, "agent")} onGo={() => { setCareer(c => (c ? markNewThing(markAppOpened(giveGarden(c), "garden")) : c)); setGardenArrive("gate"); openHub("garden"); }} />}
      {mechGuide && (() => {
        const g = mechanicDef(mechGuide).guide;
        // Headers and volleys: try them straight away in the Aerial drill
        // (Mikey's phone test, 17 Nov 2026, 47:40: "it should have given me
        // some sort of tutorial that I could try that feature out").
        const tryAerial = mechGuide === "aerial" ? () => {
          setCareer(c => (c ? markNewThing(markSeen(c, `mech-${mechGuide}`)) : c));
          if (trainingLeft(career) > 0 || trainingDayOn(career)) handleTrain("aerial");
          else { setTrainingTab("training"); setActiveNav("skills"); setPhase("skills"); }
        } : undefined;
        return <StoryBeatPop key={`mech-${mechGuide}`} text={{ who: "New in your game", icon: g.icon, title: g.title, line: g.line, button: tryAerial ? "Later" : "Got it" }}
          onTry={tryAerial} tryLabel="Try a header now"
          onGo={() => setCareer(c => (c ? markNewThing(markSeen(c, `mech-${mechGuide}`)) : c))} />;
      })()}
      {askSlot && (
        <SlotQuestion
          onLeague={() => setCareer(c => (c ? setBottomLeft(c, "league") : c))}
          onKeep={() => setCareer(c => (c ? setBottomLeft(c, "achievements") : c))}
        />
      )}
      {up === "chain" && chainPop && (
        <AchievementPop label={chainPop.label} unlocked={chainPop.unlocked} phone={chainPop.phone} onClose={() => setChainPop(null)} onSeeAll={career.unlocks && !chainPop.stay ? seeAllAchievements : undefined} />
      )}
      {up === "earned" && earnPops.length > 0 && (
        <AchievementPop key={earnPops[0].id} label={earnPops[0].label} unlocked={earnPops[0].unlocked} record={earnPops[0].kind === "record"} onClose={() => setEarnPops(q => q.slice(1))} onSeeAll={earnPops[0].kind === "achievement" ? seeAllAchievements : undefined} />
      )}
      {/* The rest days' energy, after a match (v0.24, P2-82). */}
      {up === "opening" && turn && (
        <OpeningUnlocked key={turn.id} id={turn.id as OpeningId} onUse={() => { pickOpening(turn.id as OpeningId); openingTold(turn.id as OpeningId); }} onClose={() => openingTold(turn.id as OpeningId)} />
      )}
      {up === "energy" && energyBack !== null && (
        <EnergyBackToast amount={energyBack} onDone={() => setEnergyBack(null)} />
      )}
      {lockNote && (
        <div className="pointer-events-none fixed inset-x-3 bottom-[86px] z-[90] mx-auto flex max-w-sm items-center gap-2 rounded-xl bg-gray-950/95 px-3 py-2 text-[12px] font-black text-white ring-1 ring-amber-300/40 shadow-lg">
          <span>{/gems|Golden Pass/.test(lockNote) ? "💎" : "🔒"}</span><span>{lockNote}</span>
        </div>
      )}
      {up === "star" && newStar !== null && (
        <button onClick={() => setNewStar(null)} className="fixed inset-0 z-[80] grid place-items-center bg-black/90 p-6 text-center" aria-label="Close">
          {/* The name is about your career, never the club you're at
              (Harry, 1 Oct 2026: "Non-league regular" while in the Prem). */}
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.25em] text-amber-300">Star rating</div>
            <div className="mt-1 text-[72px] font-black italic leading-none text-white" style={{ textShadow: "0 0 24px rgba(251,191,36,.7)" }}>★ {newStar}</div>
            <div className="mt-2 text-[15px] font-black text-amber-300">{starTitle(newStar)}</div>
            <div className="mt-6 inline-block rounded-xl bg-amber-400 px-5 py-2 text-sm font-black text-gray-950">Continue</div>
          </div>
        </button>
      )}
      {/* These wait their turn (K24): on Home, and on Training and the Phone, never on top of another card. */}
      {up === "achievement" && offMatchAch && offMatchAch.items.length > 0 && (
        <AchievementToasts items={offMatchAch.items} star={offMatchAch.star} hold={3200} tapCloses onDone={() => setOffMatchAch(null)} />
      )}
      {ratingChange && (
        <div className="mb-2 bg-emerald-500 border border-emerald-300 rounded-lg p-2 text-center text-black font-black text-xs animate-pulse">
          ▲ Star rating up: ★{ratingChange.from} → ★{ratingChange.to}
        </div>
      )}
      {phase === "dashboard" && career.managerNews && (dugoutPlain || up === "dugout") && (
        // Said in the manager's office when the 3D office look is on
        // (MANAGER_PLAN.md §2); Continue there is this banner's own dismiss.
        <ManagerNewsInOffice career={career} onPlain={setDugoutPlain} onDismiss={() => setCareer(c => (c && c.managerNews ? { ...c, managerNews: null } : c))}>
        <div className="mb-3 rounded-xl border border-red-500/50 bg-red-500/15 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-red-200">In the dugout</div>
            {/* Persisted CareerState, not a transient toast — see managerNews's
                own comment on why it needs an explicit dismiss rather than a
                timeout: reported directly, this banner used to sit on the
                dashboard for the rest of the entire season (every match,
                every Home tap) because nothing ever cleared it before the
                NEXT sacking or the next rollover, whichever came first. */}
            <button
              onClick={() => setCareer(c => (c && c.managerNews ? { ...c, managerNews: null } : c))}
              className="shrink-0 text-red-200/70 hover:text-white text-sm leading-none"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
          <p className="mt-1 text-xs text-white">{career.managerNews}</p>
        </div>
        </ManagerNewsInOffice>
      )}
      {swipeActive && (
        <MatchNotFinished scope={slotScope(scopeRef.current, activeSlot)} career={career} next={nextFixture} onKickOff={() => setPhase("pre-match")} show={up === "match"} onWaiting={setMatchLeft} />
      )}
      {up === "captain" && (
        // Made captain: the manager tells you, once (lib/star/managerMoments.ts).
        <CaptainInOffice career={career} onDone={() => setCareer(c => (c ? { ...c, captainMomentPending: false } : c))} />
      )}
      {/* The season-over card is the "End of Season 🏆" chip on Home now
          (navigation round 1, research §6 item 13): same action, top of the list. */}
      {phase === "media" && activeNav === "media" && phoneApp()}
      {/* ── The swipe home screens: Stats · Home · Training ──
          Harry, 27 Sep 2026: stats on the left, training on the right, the
          next game, form, energy and you in your kit in the middle. The
          right-hand screen IS the "skills" phase, so the Training button,
          every Back-to-Life path and a swipe all land in the same place. */}
      {phase === "skills" && trainingBody}
      {swipeActive && (
        <SwipePages
          inset
          index={homePage}
          onIndex={(i) => {
            if (i === 2 && shopLookNow === "new" && isOpen(career, "shop")) {
              // Straight into the Showroom; Back from it lands on Home. The
              // phone step's pointer is answered by the Showroom itself (it
              // opens on the phone while you have none).
              const phoneStep = nextStep(career)?.id === "buy-phone";
              if (phoneStep) setCareer(c => (c ? markSeen(markSeen(c, "shop-intro"), "help-shop") : c));
              setHomePage(1);
              setActiveNav("home");
              setPhase(phoneStep ? "shop-lifestyle" : lastShowroom.current);
              return;
            }
            setHomePage(i as 0 | 1 | 2);
            setActiveNav("home");
            setPhase("dashboard");
          }}
          labels={["Stats", "Home", "Shop"]}
          // The Shop is a shop, not a light-green page (v0.25, P44).
          tones={[undefined, undefined, "calm"]}
          // Small arrows at the bottom edge instead of a tab row (Harry, 1 Oct
          // 2026); Home's pitch runs under them. Stats has no left arrow: League is in the bar (Mikey, 22 Oct 2026).
          arrows={{
            icons: ["📊", "🏠", "🛍️"],
            bleed: [1],
            hidden: [...(isOpen(career, "stats") ? [] : [0]), ...(isOpen(career, "shop") ? [] : [2])],
          }}
        >
          {[
            isOpen(career, "stats")
              ? <StatsTabs key="stats" career={career} onRenew={() => setPhase("contract-renewal")} onRetireAfter={(season) => setCareer((c) => (c ? { ...c, retireAfter: season ?? undefined } : c))} hallRecords={hallRecords} achievementsTop={career.unlocks ? <UnlockChallenges career={career} onGo={goStep} /> : undefined} />
              : <LockedPage key="stats" title="Stats" feature="stats" hint={lockHint(career, "stats")} />,
            <HomeHub
              key="home"
              career={career}
              nextFixture={nextFixture}
              nextMatchDate={nextMatchDate ?? undefined}
              myTeam={nextFixture ? myTeam(nextFixture) : career.player.club}
              hallChase={hallChaseLine(career, hallRecords)?.text ?? null}
              onUseCan={handleUseCan}
              onBuyCan={handleBuyKib}
              onOpen={openHub}
              onLeague={isOpen(career, "league") ? () => handleNavigate("league") : undefined}
              needs={needList.length > 0 ? { need: needList[0], more: needList.length - 1, onClick: needGo[needList[0].id] } : null}
              onDaily={() => setDailyOpen(true)}
              windowLine={homeWindowLine(career)}
              busy={up !== null && up !== "energy"}
            />,
            isOpen(career, "shop")
              ? (shopLookNow === "new"
                ? <StoreLanding key="shop" career={career} onOpen={(ph) => openHub(ph, FROM_SHOP_PAGE)} sponsorsLock={isOpen(career, "sponsors") ? undefined : "Play well"} />
                : <ShopPage key="shop" career={career} onOpen={(ph) => openHub(ph, FROM_SHOP_PAGE)} sponsorsLock={isOpen(career, "sponsors") ? undefined : "Play well"} />)
              : <LockedPage key="shop" title="Shop" feature="shop" hint={lockHint(career, "shop")} />,
          ]}
        </SwipePages>
      )}
      {/* Above every phase, because winning it can land on the post-match
          screen and must not be something you have to go looking for. */}
      {up === "potm" && potmWin && career && (
        <PotmWinModal award={potmWin} career={career} onClose={() => setPotmWin(null)} />
      )}
      {/* Guests only (lib/guest): "Save your career", at its own good moments. Then what a signed-in player earns by playing. */}
      {noSignUpNeeded() && <GuestSavePrompt career={career} scope={scopeRef.current} home={onHomePage && up === null} />}
      <AccountRewards career={career} scope={scopeRef.current} testCareer={activeSlot === TEST_SLOT} home={onHomePage && up === null} />
    </DashboardShell>
    </PitchScope>
  );
}

function TrainingTabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`py-2 rounded-lg font-black text-xs transition ${
        active ? "bg-emerald-600 text-white" : "bg-gray-700 text-gray-300 hover:bg-gray-600"
      }`}
    >
      {label}
    </button>
  );
}

// ── Settings → UI: Old | New (Harry, 1 Oct 2026; lib/star/uiLook.ts) ──
//
// Old UI is the career exactly as it was on branch Harry, frozen in
// components/star/legacy/. It still plays THE real match: this file is the
// one place allowed to mount <CanvasMatch> (scripts/one-engine-guard.mjs), so
// the old shell is handed it here instead of mounting its own.
function OldUiMatch(props: React.ComponentProps<typeof CanvasMatch>) {
  return <CanvasMatch {...props} />;
}

// The first load's opening (components/star/loading/BootScreen.tsx): drawn on the
// server with the first bytes, it covers the code download and "Loading
// career…". Its intro holds at least 2.8 s and never ends before the game's
// first real screen is up, then its last beat and a fade (lib/star/loading/intro.ts;
// Harry, 28 Nov 2026: "I don't want a 0.3 second opening intro"). A tap skips it after 1 s.
const BOOT_DONE = "kib-boot-done";
let booted = false, bootReadyAt: number | null = null, bootOver = false;
function bootDone() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  // after this render is on the screen, so the opening never uncovers a blank frame
  requestAnimationFrame(() => { bootReadyAt = performance.now(); window.dispatchEvent(new Event(BOOT_DONE)); });
}
// TAP TO START (Harry, 28 Nov 2026, 14:05): in the New UI the intro holds its final frame with "Tap to start",
// then fades onto the main menu (components/star/menu/career/CareerMenu.tsx), which opens its gate (lib/star/loading/introGate.ts).
// The Old UI, and drivers that skip the title (titleScreenSkipped), fade straight in as before.
function Boot({ ui }: { ui: string | null }) {
  const [clock, setClock] = useState<IntroClock>({ readyAt: bootReadyAt, skippedAt: null });
  const [stage, setStage] = useState<IntroStage>(bootOver ? "gone" : "intro");
  useEffect(() => {
    if (ui !== null) setClock((c) => ({ ...c, holdForTap: ui === "new" && !titleScreenSkipped() }));
  }, [ui]);
  useEffect(() => { if (stage === "tap") introHolds(); if (stage === "fading" || stage === "gone") openIntroGate(); }, [stage]);
  useEffect(() => {
    if (stage !== "tap") return;
    const key = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); setClock((c) => (c.startedAt == null ? { ...c, startedAt: performance.now() } : c)); playTapCheer(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [stage]);
  useEffect(() => {
    if (ui === "old") bootDone(); // the Old UI has its own loading
    const ready = () => setClock((c) => ({ ...c, readyAt: bootReadyAt ?? performance.now() }));
    if (bootReadyAt !== null) ready();
    window.addEventListener(BOOT_DONE, ready);
    return () => window.removeEventListener(BOOT_DONE, ready);
  }, [ui]);
  useEffect(() => {
    const now = performance.now();
    const s = bootOver ? "gone" : introStage(clock, now);
    setStage(s);
    if (s === "gone") { bootOver = true; return; }
    const nx = nextIntroChange(clock, now);
    if (nx === null) return;
    const id = window.setTimeout(() => setClock((c) => ({ ...c })), Math.max(0, nx - now) + 4);
    return () => clearTimeout(id);
  }, [clock]);
  const up = stage !== "gone";
  // the crowd's cheer starts on the "Tap to start" tap (card B3, lib/star/loading/introCheer.ts): fetched just before it
  useEffect(() => { if (clock.holdForTap && (stage === "finale" || stage === "tap")) prepareTapCheer(); }, [stage, clock.holdForTap]);
  // while it is up (its fade too), tips wait (lib/star/loading/state.ts)
  useEffect(() => (up ? curtainUp() : undefined), [up]);
  const tap = () => {
    const now = performance.now();
    if (stage === "tap") { setClock((c) => (c.startedAt == null ? { ...c, startedAt: now } : c)); playTapCheer(); return; }
    if (canSkip(now)) setClock((c) => (c.skippedAt === null ? { ...c, skippedAt: now } : c));
  };
  return up ? <BootScreen stage={stage} onTap={tap} /> : null;
}

export default function StarDevPage() {
  const ui = useUiVersionOrNull();
  // Nothing until this device's choice is known: each UI loads and saves the
  // career the moment it mounts, so the wrong one must never flash up.
  return (
    <>
      {ui === null ? null : ui === "old" ? <LegacyStarDevPage Match={OldUiMatch} /> : <NewUiStarDevPage />}
      {ui === "new" && <CareerWait />}
      <Boot ui={ui} />
    </>
  );
}
