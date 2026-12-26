# Phone participation

The website offers an interactive **text** practice flow at /phone in demo mode. No call is placed and no SMS is sent. A confirmed practice submission changes the signed-in demo resident's actual test ballot.

## Operator setup

1. Choose an operator supporting inbound calls, DTMF, two-way SMS, authenticated callbacks, repeat handling and an approved service number in the intended region. Confirm local availability, enrolment, pricing, consent, opt-out and retention requirements. No telephone service, credits or approved number are included.
2. On a staging site set DC_PHONE_NUMBER in international format, including the leading plus, and DC_GATEWAY_SECRET to a private random string of at least 32 characters. Use a separate staging secret. DC_WEBHOOK_ORIGIN may specify a public HTTPS origin rather than NEXT_PUBLIC_APP_URL. The endpoints are disabled without the number and secret.
3. For a generic provider, put scripts/gateway.mjs in an authenticated server-side relay. Verify the operator signature and intended destination before using relayTurn. Normalize sender, session, event and input. Preserve event IDs on retries. Deliver replies in order and do not log phone numbers, PINs or ballot contents. For SMS use a stable session and the message ID as event. For IVR use the call ID as session, a unique ID per turn and digits terminated by #. Begin voice calls with START. Reject late or out-of-order turns at the relay.
4. The app accepts POST /api/phone/sms or /api/phone/ivr with UTF-8 JSON containing sender, session, event and input. The helper sends X-DC-Time in milliseconds and X-DC-Signature as the hex HMAC-SHA256 of timestamp, a period, channel, a period and the exact raw body. It returns text, language, end and finishKey. Respond through the carrier. The code also includes an optional Twilio signed form adapter using TWILIO_AUTH_TOKEN, with optional DI_VOICE_EN, DI_VOICE_TA, DI_VOICE_HI, DI_VOICE_MR, DI_VOICE_KN and DI_VOICE_BN. Confirm supported voices and local service before using it. The generic relay is the integration point for other providers.
5. Test with consenting accounts, rejected inputs, cancellations, network retries, stale receipts, language switching, timeouts and the same web and phone identity. Review the experience with speakers of each language. Do not offer a real telephone ballot before identity and carrier checks are complete.

## Caller flow

Send START. Choose 1 Chennai, 2 Mumbai, 3 Bengaluru, 4 Kolkata or 5 Delhi. The initial menus are in English. Choose 1 for project updates and simple advisory feedback, 2 for an anonymous volunteer-interest count, 3 to vote, or 0 to exit. Interest does not reserve a shift. SMS/IVR feedback is stored separately from votes and is not a count of unique residents.

For voting, obtain a code in the selected city's phone page or from an authorised organiser under Organiser desk. The issuer must have consent. The code is bound to the phone, city, current round and eligible resident. A new code invalidates previous access for that number or resident in the city. Codes are single-use, expire after 15 minutes and have a limited attempt count. Stale sessions are cleared on subsequent interactions.

Ballot choices are 1 English, 2 Tamil, 3 Hindi, 4 Marathi, 5 Kannada and 6 Bengali. The prompts have regional translations. Submitted project text may stay in its original language. Review all projects, assign votes and confirm. Only the latest confirmed ballot counts. The same resident cannot gain another 100 credits by changing channels. A conflicting web edit requires a restart. A service provider can retain voice or SMS content. This channel is unsuitable for a confidential election.
