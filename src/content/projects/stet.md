---
title: Stet
order: 2
kind: Personal
stack: Kotlin, Swift
summary: A voice memory assistant. Say where you put your passport, ask for it later. One spoken sentence can become several tasks and reminders.
note: Private by design. It works offline, and uses Gemini Nano and Apple Intelligence where the phone supports them, with a rule-based fallback.
description: Case study of Stet, a private, offline voice memory assistant built natively in Kotlin for Android and Swift for iOS, with on-device AI and a rule-based fallback.
role: Personal project. The iPhone app first, then the Android port.
---

## Problem

I tell myself where I put things and then forget. Notes apps do not help, because I never search them and they never clean up. A parking slot matters for hours. A borrowed drill matters until it comes back. A passport location matters until I move it.

I wanted one sentence in, and the right reminder out at the right time, without sending anything to a server.

## What I built

Two native apps. You say or type a sentence. Stet works out what it is, how long it matters and when it should come back.

- **Remember.** "Parked at B2, slot 14" becomes a short-lived memory. "Gave Rahul my drill" becomes a check-in two weeks later.
- **Ask.** "Where did I park?" finds the memory by meaning, not only by exact words.
- **Split.** One sentence can hold several facts. Each becomes its own memory.
- **Clean up.** Temporary memories expire. Others are filed away or asked about again after a while.

Every memory has one of five lifecycles: temporary, until changed, recurring, lent out, or expiring. Codes and passwords can be marked private and sit behind Face ID or a fingerprint.

## My role

Personal project. I built the iPhone app first, in Swift, then ported it to Android in Kotlin.

## Architecture

The two apps share one design.

1. **Understanding.** A parser chain tries the on-device AI model first: Apple Foundation Models on iPhone, Gemini Nano through ML Kit on Android. Any failure or empty answer falls through to a rule-based parser. The chain records which engine really produced each result, so reports are honest.
2. **Strict model output.** Models only see typed JSON requests, and anything malformed falls through. Private memories never reach a model.
3. **Android core.** All the rules sit in a pure Kotlin module with no Android imports: parser, lifecycle policy, search, update resolver, cleanup and reminder planning. They run as fast JVM tests. The app module adds Room, Keystore encryption, AlarmManager, WorkManager, geofencing and a Compose UI.
4. **Search.** Memories are embedded on the device. Apple's sentence embeddings are used on iPhone, and a bundled MediaPipe Universal Sentence Encoder on Android. Keyword overlap is blended in so exact words still win.
5. **Privacy.** There is no server. Speech is transcribed on the device.

## The hard problem

On Android, search matched everything.

I had tuned the similarity thresholds on iPhone. The Android embedder gave scores of 0.75 to 0.93 even for unrelated phrases, because the raw vectors share a large common component. Any threshold I picked either matched everything or nothing.

The fix was to centre the vectors: subtract the mean of a fixed set of everyday phrases, then re-normalise. Unrelated pairs now score between -0.15 and 0.49, and related pairs between 0.56 and 0.94. A calibration test asserts that separation, so a change of embedder fails loudly.

## What I would improve

Every accuracy number so far comes from the rule-based parser, not the AI model. It scores 49 of 50 on my own sentence fixture. Gemini Nano reports "unavailable" on my Galaxy S23, and the Apple model never ran in the simulator. I need a supported phone for each before I claim anything about the models.

The widget, the Quick Settings tile and geofence enter and exit events are built but not exercised on a device. The calibration sample is small and synthetic, so I expect to tune it with real memories.
