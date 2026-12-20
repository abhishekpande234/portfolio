---
title: Carselona
order: 3
kind: Professional
stack: Flutter
summary: The app for a subscription-based car cleaning service in Bengaluru. I'm the product engineer on the Flutter app, with admin panel and backend work too.
note: Public information only.
description: Case study of Carselona, the customer app for a subscription-based car cleaning service in Bengaluru, built with Flutter for Android and iOS.
role: Product engineer on the Flutter app, with admin panel and backend work.
links:
  - label: Play Store
    href: https://play.google.com/store/apps/details?id=com.carselonadaily.carselonacustomer
  - label: App Store
    href: https://apps.apple.com/in/app/carselona/id1550618291
---

## Problem

Car cleaning at home is easy to promise and hard to keep consistent. Customers want to know who is coming and when, and they want to change plans without a phone call. The business needs to run daily cleaning routes reliably.

## What I built

Carselona is a subscription car cleaning service in Bengaluru. The app puts the customer in control of the service: manage subscriptions, see upcoming cleanings, tell the service when they will not be home, and report an issue.

I work on the Flutter app for Android and iOS, and on the admin panel and backend that sit behind it.

## My role

Product engineer on the Flutter app, with admin panel and backend work too. I take features from requirements and architecture through store release, production monitoring and hotfixes.

## Architecture

Feature-first Clean Architecture with the repository pattern and dependency injection. State is BLoC/Cubit, covering loading, success, empty and error states, pull-to-refresh, pagination and duplicate-request protection.

The data layer uses REST with centralised error handling, token refresh, caching and offline behaviour. Operational job workflows also sync in real time. Firebase covers Analytics, Crashlytics, FCM and Remote Config, alongside deep links and background tasks. Native Android and iOS modules are reached through Method and Event Channels in Kotlin and Swift.
