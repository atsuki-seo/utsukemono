--------------------------- MODULE GamePhase ---------------------------
(* Abstract model of Utsukemono phase progression (packages/core advance.ts)
   and phase-related invariants (invariants.ts). Four-player standard layout
   is collapsed into alive wolf and village counts. Rule-pack knobs are
   CONSTANTS so TLC tracks the same surface as core settings. *)

EXTENDS Naturals, TLC

CONSTANTS
  MaxDay,
  NumWolves,
  NumVillage,
  TiePolicy,
  SeerActsOnFirstNight,
  EnforceLastGuard

MaxPlayers == NumWolves + NumVillage
Phases == {"night", "day", "vote"}
NullPhase == "null"
Statuses == {"waiting", "playing", "finished"}
NoWinner == "none"
Winners == {NoWinner, "village", "werewolf"}
TiePolicies == {"noExecutionOnTie", "randomAmongTied"}

VARIABLES status, phase, day, wolves, village, winner, lastProtectActive

vars == <<status, phase, day, wolves, village, winner, lastProtectActive>>

AliveTotal == wolves + village

HasWin(w, v) ==
  \/ w = 0
  \/ (w > 0 /\ w >= v)

WinnerFor(w, v) ==
  IF w = 0 THEN "village" ELSE "werewolf"

TypeInvariant ==
  /\ status \in Statuses
  /\ phase \in Phases \cup {NullPhase}
  /\ day \in 1..MaxDay
  /\ wolves \in 0..NumWolves
  /\ village \in 0..NumVillage
  /\ AliveTotal \in 0..MaxPlayers
  /\ winner \in Winners
  /\ TiePolicy \in TiePolicies
  /\ SeerActsOnFirstNight \in BOOLEAN
  /\ EnforceLastGuard \in BOOLEAN
  /\ lastProtectActive \in BOOLEAN

Inv_FinishedPhaseNull ==
  (status = "finished") => (phase = NullPhase)

Inv_NullPhaseOnlyWhenIdle ==
  (phase = NullPhase) => (status \in {"waiting", "finished"})

Inv_WaitingPhaseNull ==
  (status = "waiting") => (phase = NullPhase)

Inv_PlayingHasPhase ==
  (status = "playing") => (phase \in Phases)

Inv_WinnerImpliesFinished ==
  (winner # NoWinner) => (status = "finished")

Inv_WinPendingWhilePlaying ==
  /\ (status = "playing") => ~HasWin(wolves, village)
  /\ (status = "finished") => HasWin(wolves, village) \/ winner # NoWinner

Inv_NonNegativeFaction ==
  /\ wolves >= 0
  /\ village >= 0

(* Mirrors assertInvariants parity / eliminate-wolves checks while playing. *)
Inv_PlayingWinDetection ==
  (status = "playing") =>
    /\ (wolves = 0) => FALSE
    /\ (wolves > 0 /\ wolves >= village) => FALSE

Init ==
  /\ status = "waiting"
  /\ phase = NullPhase
  /\ day = 1
  /\ wolves = NumWolves
  /\ village = NumVillage
  /\ winner = NoWinner
  /\ lastProtectActive = FALSE

StartGame ==
  /\ status = "waiting"
  /\ status' = "playing"
  /\ phase' = "night"
  /\ day' = 1
  /\ wolves' = NumWolves
  /\ village' = NumVillage
  /\ winner' = NoWinner
  /\ lastProtectActive' = FALSE

NightKillOrSkip ==
  \/ /\ wolves > 0
     /\ village > 0
     /\ village' = village - 1
     /\ wolves' = wolves
     /\ lastProtectActive' = FALSE
  \/ /\ village' = village
     /\ wolves' = wolves
     /\ lastProtectActive' = FALSE
  \/ /\ EnforceLastGuard
     /\ lastProtectActive
     /\ wolves > 0
     /\ village > 0
     /\ village' = village - 1
     /\ wolves' = wolves
     /\ lastProtectActive' = FALSE
  \/ /\ wolves > 0
     /\ village > 0
     /\ ~(EnforceLastGuard /\ lastProtectActive)
     /\ village' = village
     /\ wolves' = wolves
     /\ lastProtectActive' = TRUE

ResolveNight ==
  /\ status = "playing"
  /\ phase = "night"
  /\ ~SeerActsOnFirstNight \/ day # 1 \/ TRUE
  /\ NightKillOrSkip
  /\ LET won == HasWin(wolves', village')
     IN IF won
        THEN /\ status' = "finished"
             /\ phase' = NullPhase
             /\ winner' = WinnerFor(wolves', village')
             /\ UNCHANGED day
        ELSE /\ status' = "playing"
             /\ phase' = "day"
             /\ winner' = NoWinner
             /\ UNCHANGED day

AdvanceDay ==
  /\ status = "playing"
  /\ phase = "day"
  /\ phase' = "vote"
  /\ UNCHANGED <<status, day, wolves, village, winner, lastProtectActive>>

VoteEliminationClear ==
  \/ /\ wolves' = wolves - 1
     /\ village' = village
  \/ /\ village' = village - 1
     /\ wolves' = wolves

VoteEliminationTie ==
  \/ /\ TiePolicy = "noExecutionOnTie"
     /\ village' = village
     /\ wolves' = wolves
  \/ /\ TiePolicy = "randomAmongTied"
     /\ VoteEliminationClear

ResolveVote ==
  /\ status = "playing"
  /\ phase = "vote"
  /\ \/ VoteEliminationClear
     \/ VoteEliminationTie
  /\ LET won == HasWin(wolves', village')
     IN IF won
        THEN /\ status' = "finished"
             /\ phase' = NullPhase
             /\ winner' = WinnerFor(wolves', village')
             /\ UNCHANGED <<day, lastProtectActive>>
        ELSE /\ status' = "playing"
             /\ winner' = NoWinner
             /\ phase' = "night"
             /\ day' = IF day < MaxDay THEN day + 1 ELSE day
             /\ UNCHANGED lastProtectActive

Next ==
  \/ StartGame
  \/ ResolveNight
  \/ AdvanceDay
  \/ ResolveVote

Spec == Init /\ [][Next]_vars

DayBound == day <= MaxDay

====