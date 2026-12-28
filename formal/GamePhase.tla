--------------------------- MODULE GamePhase ---------------------------
(* Abstract model of Utsukemono phase progression (packages/core advance.ts)
   and phase-related invariants (invariants.ts). Four-player standard layout
   is collapsed into alive wolf and village counts. *)

EXTENDS Naturals, TLC

CONSTANTS MaxDay, NumWolves, NumVillage

MaxPlayers == NumWolves + NumVillage
Phases == {"night", "day", "vote"}
NullPhase == "null"
Statuses == {"waiting", "playing", "finished"}
NoWinner == "none"
Winners == {NoWinner, "village", "werewolf"}

VARIABLES status, phase, day, wolves, village, winner

vars == <<status, phase, day, wolves, village, winner>>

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

StartGame ==
  /\ status = "waiting"
  /\ status' = "playing"
  /\ phase' = "night"
  /\ day' = 1
  /\ wolves' = NumWolves
  /\ village' = NumVillage
  /\ winner' = NoWinner

NightKillOrSkip ==
  \/ /\ wolves > 0
     /\ village > 0
     /\ village' = village - 1
     /\ wolves' = wolves
  \/ /\ village' = village
     /\ wolves' = wolves

ResolveNight ==
  /\ status = "playing"
  /\ phase = "night"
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
  /\ UNCHANGED <<status, day, wolves, village, winner>>

VoteElimination ==
  \/ /\ village' = village
     /\ wolves' = wolves
  \/ /\ wolves > 0
     /\ wolves' = wolves - 1
     /\ village' = village
  \/ /\ village > 0
     /\ village' = village - 1
     /\ wolves' = wolves

ResolveVote ==
  /\ status = "playing"
  /\ phase = "vote"
  /\ VoteElimination
  /\ LET won == HasWin(wolves', village')
     IN IF won
        THEN /\ status' = "finished"
             /\ phase' = NullPhase
             /\ winner' = WinnerFor(wolves', village')
             /\ UNCHANGED day
        ELSE /\ status' = "playing"
             /\ winner' = NoWinner
             /\ phase' = "night"
             /\ day' = IF day < MaxDay THEN day + 1 ELSE day

Next ==
  \/ StartGame
  \/ ResolveNight
  \/ AdvanceDay
  \/ ResolveVote

Spec == Init /\ [][Next]_vars

DayBound == day <= MaxDay

====