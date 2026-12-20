---
title: Snuggle Sync
order: 1
kind: Personal
stack: Flutter, Firebase
summary: A partner-connect app with a real-time shared canvas. One person draws, the other sees it live, and both can draw at once.
note: Built with AI-assisted development.
description: Case study of Snuggle Sync, a Flutter and Firebase app with a real-time shared drawing canvas. Chunked stroke sync, deterministic ordering, undo, offline queue.
role: Personal project, built solo with AI-assisted development.
demo: canvas
---

## Problem

Long-distance partners, friends and family want a small shared space that feels alive. A chat thread does not. A canvas that updates while you watch does.

The hard part is not drawing. It is two people drawing at once, over a flaky connection, and both screens ending up with the same picture.

## What I built

A real-time shared drawing canvas, plus the app around it: email sign-in, invites and shared spaces, a saved-memories gallery, reactions and push notifications. Moods, countdowns, daily questions, shared notes and virtual hugs sit alongside. Android and iOS home-screen widgets show the latest canvas. The app is in English and Spanish.

The backend is Firebase: Auth, Firestore, Realtime Database for live strokes, Storage, FCM and Cloud Functions in TypeScript.

## My role

Personal project, built solo with AI-assisted development.

## Architecture

The Flutter app uses feature-first Clean Architecture with BLoC/Cubit. Presentation and domain code never import Firebase. Only each feature's data layer does, behind repository interfaces, so the sync rules can be tested without a backend.

A stroke travels like this:

1. **Chunking.** Pointer points are buffered and sent in chunks of 24 points or 200 ms, whichever comes first. Each chunk has a deterministic key, so a retried write cannot create a duplicate.
2. **Optimistic drawing.** Your own stroke renders in the same frame as the touch. It does not wait for the network. The canvas repaints through a plain `ChangeNotifier`, not through BLoC state, to keep frames cheap.
3. **Ordering.** Realtime Database holds strokes, chunks and undo/redo events. A pure Dart function filters by canvas epoch, resolves undo tombstones and sorts by server timestamp, client sequence and stroke id. Every device runs the same function, so every device paints the same picture.
4. **Clear and offline.** Clear bumps an epoch in a transaction. Edits made offline go into a Hive-backed queue and are checked against the epoch on reconnect. If the canvas was cleared meanwhile, you choose whether to reapply or discard.
5. **Compaction.** A scheduled Cloud Function runs the same ordering algorithm in TypeScript and folds old strokes into a baseline, so snapshots stay small. A shared fixture keeps the Dart and TypeScript versions in agreement.

## The hard problem

Strokes appeared not to sync at all, or seemed to replace each other. There was no error anywhere.

Realtime Database silently turns a node into an array when all its child keys are consecutive small integers. My chunk keys were `0`, `1`, `2`, so a stroke's chunks came back as a list and my map-based parsing quietly dropped them.

The fix was a letter prefix: `c0`, `c1`, `c2`. A node with any non-numeric key is never converted. It now lives in one small `StrokeChunkKey` type with a comment saying why, so nobody tidies it back.

## What I would improve

The 24-point and 200 ms chunk sizes are starting values. I have not tuned them on real devices and networks, and the code says so.

The Clear button is visible to everyone, and the server rejects it for people without permission. The button should be hidden on the client as well.

The app still runs against the local Firebase emulator, not a live project. Connecting a real project and shipping to testers is the next step.
