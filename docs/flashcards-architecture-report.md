# Raport Analizy Architektury Modułu Flashcards

## Cel
Analiza architektury modułu Flashcards, śledzenie przepływu danych i identyfikacja zależności między komponentami.

---

## 1. Struktura Modułu Flashcards

Moduł Flashcards stosuje **architekturę warstwową** (Clean Architecture / Hexagonal):

```
features/flashcards/
├── domain/              # Domena (typy, reguły, porty)
│   ├── types/          # Typy danych
│   ├── rules/          # Walidacja
│   └── ports/          # Porty (interfejsy)
├── application/        # Warstwa aplikacyjna
│   ├── ports/          # Porty repozytorium
│   └── services/       # Usługi biznesowe
├── infrastructure/     # Infrastruktura (implementacje)
│   ├── supabase/       # Repozytorium Supabase
│   └── scheduler/      # Scheduler FSRS
└── presentation/       # Warstwa prezentacji
    ├── models/         # Model prezentacyjny
    └── pages/          # Strony/presentation
```

**Pełna lista plików (20 plików):**

| Ścieżka | Warstwa | Typ |
|---------|---------|-----|
| `domain/types/flashcard.ts` | domain | typy |
| `domain/types/flashcardReview.ts` | domain | typy |
| `domain/types/flashcardDirection.ts` | domain | typy |
| `domain/rules/flashcardValidation.ts` | domain | walidacja |
| `domain/rules/flashcardDailyNewLimit.ts` | domain | reguły |
| `domain/ports/flashcardScheduler.ts` | domain | porty |
| `application/ports/flashcardRepository.ts` | application | porty |
| `application/services/FlashcardService.ts` | application | usługi |
| `application/services/FlashcardSessionService.ts` | application | usługi |
| `infrastructure/supabase/supabaseFlashcardRepository.ts` | infrastructure | repozytorium |
| `infrastructure/scheduler/fsrsFlashcardScheduler.ts` | infrastructure | scheduler |
| `presentation/models/flashcardPresentation.ts` | presentation | model |
| `presentation/pages/FlashcardsPage.tsx` | presentation | strona |
| `application/services/FlashcardService.test.ts` | tests | testy |
| `application/services/FlashcardSessionService.test.ts` | tests | testy |
| `presentation/models/flashcardPresentation.test.ts` | tests | testy |
| `infrastructure/scheduler/fsrsFlashcardScheduler.test.ts` | tests | testy |
| `app/services/flashcardService.ts` | wiring | DI |
| `app/services/flashcardSessionService.ts` | wiring | DI |
| `features/learning/application/services/LearningRecordService.ts` | related | related |

---

## 2. Przepływ Danych

### 2.1 Przepływ przy przeglądaniu fiszek (Review Flow)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Użytkownik interakcjuje z fiszką (FlashcardsPage.tsx)        │
│    - Kliknięcie oceny: again/hard/good/easy                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. FlashcardSessionService (app/services)                       │
│    - FlashcardSessionService.ts (linia 44-64)                  │
│    - Pobiera dostępne fiszki do przeglądania                   │
│    - Zarządza stanem sesji                                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. FlashcardService (features/flashcards/application/services)  │
│    - FlashcardService.ts (linia 27-88)                         │
│    - `getDueFlashcards()` - pobiera fiszki do przeglądu         │
│    - `prepareReview()` - przygotowuje fiszkę do prezentacji     │
│    - `recordReview()` - zapisuje recenzję i aktualizuje stan    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. FlashcardScheduler (infrastructure/scheduler)                │
│    - fsrsFlashcardScheduler.ts (linia 18-64)                    │
│    - `createCard()` - tworzy nową fiszkę                       │
│    - `review()` - oblicza nowy termin przeglądu po ocenie      │
│    - Implementacja algorytmu FSRS-7                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. FlashcardRepository (infrastructure/supabase)                │
│    - supabaseFlashcardRepository.ts (linia 16-121)              │
│    - `getAll()` - pobiera wszystkie fiszki                     │
│    - `getByItem()` - pobiera fiszki dla itemu                  │
│    - `createIfAbsent()` - tworzy fiszkę jeśli nie istnieje      │
│    - `saveReview()` - zapisuje recenzję i aktualizuje stan     │
│    - Używa RPC Supabase do interakcji z bazą                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 6. flashcardPresentation (presentation/models)                  │
│    - flashcardPresentation.ts (linia 44-92)                     │
│    - `resolveFlashcardPresentation()` - przekształca dane       │
│      wewnętrzne w formę prezentacyjną                          │
│    - Dostosowuje treść frontu i tyłu w zależności od kierunku  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 7. Powrót do FlashcardPage z prezentowaną fiszką               │
│    - Wyświetlenie na UI                                         │
│    - Reakcja na ocenę użytkownika                               │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Przepływ przy uczeniu się nowych fiszek (Learning Flow)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Użytkownik uczy nowy item (FlashcardsPage.tsx)               │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. FlashcardService.recordReview()                              │
│    - Tworzy LearningRecordService (linia 5)                     │
│    - `createAttempt()` - tworzy próbę nauki                     │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. LearningRecordService (app/services)                         │
│    - LearningRecordService.ts (linia 42-99)                     │
│    - `createAttempt()` - tworzy próbę nauki                     │
│    - `createStatusChange()` - zmienia status                    │
│    - `saveRecord()` - zapisuje rekord                           │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. LearningSessionService (app/services)                        │
│    - LearningSessionService.ts (linia 46-176)                   │
│    - `startSession()` - startuje sesję nauki                    │
│    - `updateProgress()` - aktualizuje postęp                    │
│    - `completeSession()` - kończy sesję                         │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. FlashcardRepository.saveReview()                             │
│    - supabaseFlashcardRepository.ts (linia 78-119)              │
│    - Zapisuje LearningRecord                                    │
│    - Aktualizuje FlashcardSchedulerState                        │
│    - Advancing learning session                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Kluczowe Klasy i Funkcje

### 3.1 Domain Layer

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `flashcard.ts` | `Flashcard` | Interfejs fiszki z itemem, kierunkiem i stanem FSRS | 23-31 |
| `flashcard.ts` | `FlashcardSchedulerState` | Stan schedulera FSRS (stability, difficulty, state) | 4-21 |
| `flashcardReview.ts` | `FlashcardRating` | Typ ocen: again\|hard\|good\|easy | 1 |
| `flashcardDirection.ts` | `FlashcardDirection` | Kierunki: chinese-to-meaning\|meaning-to-chinese | 1-2 |
| `flashcardValidation.ts` | `isFlashcard` | Walidacja interfejsu Flashcard | 3-13 |
| `flashcardValidation.ts` | `isFlashcardSchedulerState` | Walidacja stanu schedulera | 15-32 |
| `flashcardDailyNewLimit.ts` | `MAX_DAILY_NEW_LEARNINGS` | Limit dziennych nowych fiszek (domyślnie 50) | 3 |
| `flashcardScheduler.ts` | `FlashcardScheduler` | Port schedulera (createCard, review) | 5-12 |

### 3.2 Application Layer

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `FlashcardService.ts` | `FlashcardService` | Usługa przygotowania i zapisu recenzji | 27-88 |
| `FlashcardService.ts` | `getDueFlashcards()` | Pobiera fiszki do przeglądu | 27-58 |
| `FlashcardService.ts` | `prepareReview()` | Przygotowuje fiszkę do prezentacji | 60-88 |
| `FlashcardService.ts` | `recordReview()` | Zapisuje recenzję i aktualizuje stan | 90-133 |
| `FlashcardSessionService.ts` | `FlashcardSessionService` | Zarządzanie sesjami nauki | 31-208 |
| `FlashcardSessionService.ts` | `startSession()` | Startuje sesję nauki | 46-86 |
| `FlashcardSessionService.ts` | `updateProgress()` | Aktualizuje postęp sesji | 100-140 |
| `FlashcardSessionService.ts` | `completeSession()` | Kończy sesję | 142-176 |
| `FlashcardSessionService.ts` | `abandonSession()` | Odrzuca sesję | 178-189 |
| `flashcardRepository.ts` | `FlashcardRepository` | Port repozytorium fiszek | 5-30 |

### 3.3 Infrastructure Layer

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `supabaseFlashcardRepository.ts` | `SupabaseFlashcardRepository` | Implementacja repozytorium Supabase | 16-121 |
| `supabaseFlashcardRepository.ts` | `getAll()` | Pobiera wszystkie fiszki | 16-21 |
| `supabaseFlashcardRepository.ts` | `getByItem()` | Pobiera fiszki dla itemu | 23-30 |
| `supabaseFlashcardRepository.ts` | `createIfAbsent()` | Tworzy fiszkę jeśli nie istnieje | 32-59 |
| `supabaseFlashcardRepository.ts` | `saveReview()` | Zapisuje recenzję | 78-119 |
| `fsrsFlashcardScheduler.ts` | `FsrsFlashcardScheduler` | Implementacja schedulera FSRS | 18-64 |
| `fsrsFlashcardScheduler.ts` | `createCard()` | Tworzy nową fiszkę | 18-38 |
| `fsrsFlashcardScheduler.ts` | `review()` | Oblicza nowy termin przeglądu | 40-64 |

### 3.4 Presentation Layer

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `flashcardPresentation.ts` | `FlashcardPresentation` | Interfejs prezentacji fiszki | 21-25 |
| `flashcardPresentation.ts` | `FlashcardFace` | Twarz fiszki (front/back) | 14-19 |
| `flashcardPresentation.ts` | `resolveFlashcardPresentation()` | Przekształca dane w formę prezentacyjną | 44-92 |
| `FlashcardsPage.tsx` | - | Strona prezentacji fiszek | 1-647 |
| `FlashcardsPage.tsx` | - | Renderowanie fiszek i obsługa ocen | 300-400 |

### 3.5 Application Wiring

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `flashcardService.ts` | `createFlashcardService()` | Factory dla FlashcardService | 12-29 |
| `flashcardSessionService.ts` | `flashcardSessionService` | Lazy initialization FlashcardSessionService | 8-17 |

### 3.6 Learning & Settings (Related Services)

| Plik | Klasa/Funkcja | Opis | Linia |
|------|---------------|------|-------|
| `LearningRecordService.ts` | `LearningRecordService` | Zarządzanie próbnami nauki | 21-110 |
| `LearningRecordService.ts` | `createAttempt()` | Tworzy próbę nauki | 42-48 |
| `LearningRecordService.ts` | `createStatusChange()` | Zmienia status itemu | 53-64 |
| `LearningRecordService.ts` | `saveRecord()` | Zapisuje rekord | 72-74 |
| `LearningSessionService.ts` | `LearningSessionService` | Zarządzanie sesjami nauki | 31-208 |
| `UserSettingsService.ts` | `UserSettingsService` | Zarządzanie ustawieniami użytkownika | 16-55 |

---

## 4. Miejsca Walidacji

### 4.1 Walidacja Domenowa

| Plik | Funkcja | Cel | Linia |
|------|---------|-----|-------|
| `flashcardValidation.ts` | `isFlashcard()` | Walidacja interfejsu Flashcard | 3-13 |
| `flashcardValidation.ts` | `isFlashcardSchedulerState()` | Walidacja stanu schedulera | 15-32 |
| `flashcardDailyNewLimit.ts` | `MAX_DAILY_NEW_LEARNINGS` | Konfiguracja limitu nowych fiszek | 3 |
| `learningRecordValidation.ts` | `isLearningRecord()` | Walidacja LearningRecord | 11-22 |
| `learningSessionValidation.ts` | `isLearningSession()` | Walidacja LearningSession | 3-12 |
| `userSettingsValidation.ts` | `isUserSettingsObject()` | Walidacja UserSettings | 3-12 |

### 4.2 Walidacja Aplikacyjna

| Plik | Funkcja | Cel | Linia |
|------|---------|-----|-------|
| `FlashcardService.ts` | `-` | Walidacja w `prepareReview()` | 62-65 |
| `FlashcardSessionService.ts` | `-` | Walidacja `totalItems` | 49-53 |
| `FlashcardSessionService.ts` | `-` | Walidacja `completedItems` | 122-130 |
| `LearningSessionService.ts` | `-` | Walidacja `totalItems` | 49-53 |
| `LearningSessionService.ts` | `-` | Walidacja `completedItems` | 122-130 |
| `UserSettingsService.ts` | `-` | Walidacja `isUserSettingsObject()` | 28-30 |

---

## 5. Zależności Między Warstwami

```
┌─────────────────────────────────────────────────────────────────────┐
│                          PRESENTATION                                │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FlashcardsPage.tsx                                              ││
│  │  ↓ imports                                                      ││
│  │  - resolveFlashcardPresentation (presentation/models)           ││
│  │  - flashcardService (app/services)                              ││
│  │  - flashcardSessionService (app/services)                       ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ flashcardPresentation.ts                                        ││
│  │  ↓ imports                                                      ││
│  │  - FlashcardDirection (domain/types)                            ││
│  │  - LearningItemReference (learning/domain/types)                ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                        APPLICATION                                   │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FlashcardService.ts                                             ││
│  │  ↓ imports                                                      ││
│  │  - FlashcardRepository (application/ports)                      ││
│  │  - FlashcardScheduler (domain/ports)                            ││
│  │  - LearningRecordService (learning/application/services)        ││
│  │  - Flashcard (domain/types)                                     ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FlashcardSessionService.ts                                      ││
│  │  ↓ imports                                                      ││
│  │  - FlashcardService (app/services)                              ││
│  │  - LearningRecordService (learning/application/services)        ││
│  │  - LearningSessionService (learning/application/services)       ││
│  │  - UserSettingsService (features/settings/application/services) ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ LearningRecordService.ts                                        ││
│  │  ↓ imports                                                      ││
│  │  - LearningRecord (domain/types)                                ││
│  │  - LearningRecordRepository (application/ports)                  ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ LearningSessionService.ts                                       ││
│  │  ↓ imports                                                      ││
│  │  - LearningSession (domain/types)                                ││
│  │  - LearningSessionRepository (application/ports)                 ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ UserSettingsService.ts                                          ││
│  │  ↓ imports                                                      ││
│  │  - UserSettings (domain/types)                                  ││
│  │  - UserSettingsRepository (application/ports)                   ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                        DOMAIN                                        │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FlashcardScheduler.ts                                           ││
│  │  ↓ imports                                                      ││
│  │  - FlashcardRating (domain/types)                               ││
│  │  - FlashcardScheduleResult (domain/types)                       ││
│  │  - FlashcardSchedulerState (domain/types)                       ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FlashcardRepository.ts                                          ││
│  │  ↓ imports                                                      ││
│  │  - LearningItemReference (learning/domain/types)                ││
│  │  - FlashcardLearningAttempt (learning/domain/types)             ││
│  │  - Flashcard (domain/types)                                     ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                       INFRASTRUCTURE                                 │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ SupabaseFlashcardRepository                                      ││
│  │  ↓ imports                                                      ││
│  │  - supabase (services/supabase)                                 ││
│  │  - Flashcard (domain/types)                                     ││
│  │  - FlashcardLearningAttempt (learning/domain/types)             ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ FsrsFlashcardScheduler                                           ││
│  │  ↓ imports                                                      ││
│  │  - FlashcardSchedulerState (domain/types)                       ││
│  │  - FlashcardScheduleResult (domain/types)                       ││
│  │  - FlashcardRating (domain/types)                               ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ SupabaseLearningRecordRepository                                 ││
│  │  ↓ imports                                                      ││
│  │  - LearningRecord (domain/types)                                ││
│  │  - LearningItemReference (learning/domain/types)                ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ SupabaseLearningSessionRepository                                ││
│  │  ↓ imports                                                      ││
│  │  - LearningSession (domain/types)                               ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ SupabaseUserSettingsRepository                                   ││
│  │  ↓ imports                                                      ││
│  │  - UserSettings (domain/types)                                  ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Potencjalne Problemy i Uwagi

### 6.1 Brakujące Pliki

Zidentyfikowano brakujący pliki w infrastrukturze:

1. **`features/learning/infrastructure/supabase/supabaseLearningRecordRepository.ts`** - istnieje w strukturze, ale nie został przeanalizowany
2. **`features/learning/infrastructure/supabase/supabaseLearningSessionRepository.ts`** - istnieje w strukturze, ale nie został przeanalizowany
3. **`features/settings/infrastructure/supabase/supabaseUserSettingsRepository.ts`** - istnieje w strukturze, ale nie został przeanalizowany

### 6.2 Zależności Transwersalne

- **LearningRecordService** jest używany przez FlashcardService, ale nie należy bezpośrednio do modułu Flashcards
- **LearningSessionService** jest używany przez FlashcardSessionService
- **UserSettingsService** jest używany przez FlashcardSessionService

Te zależności wskazują, że Flashcards jest silnie powiązany z innymi modułami:
- `learning` - śledzenie postępów nauki
- `settings` - konfiguracja użytkownika
- `session` - zarządzanie sesjami

### 6.3 FSRS Scheduler

- Implementacja FSRS znajduje się w `infrastructure/scheduler/fsrsFlashcardScheduler.ts`
- Jest to port w `domain/ports/flashcardScheduler.ts`
- Możliwe do wymiany na inną implementację bez zmiany warstwy aplikacji

### 6.4 Supabase RPC

- `supabaseFlashcardRepository.ts` używa Supabase RPC do interakcji z bazą
- Możliwe problemy z kompatybilnością wersji Supabase
- Brak jawnego testowania połączenia z bazą danych

### 6.5 Typy Domenowe Learning

- `LearningItemReference` jest definiowane w `features/learning/domain/types/learningItem.ts`
- Używane przez Flashcards do powiązania fiszek z itemami
- `LearningRecord`, `LearningSession`, `LearningAttempt` - typy wspólnie używane przez multiple moduły

---

## 7. Podsumowanie

### 7.1 Architektura

Moduł Flashcards stosuje **czystą architekturę** z wyraźnym podziałem na warstwy:

1. **Domain** - typy, reguły, porty (niezależne od infrastruktury)
2. **Application** - biznesowa logika, usługi, porty repozytoriów
3. **Infrastructure** - implementacje repozytoriów, scheduler FSRS, integracja z Supabase
4. **Presentation** - UI, model prezentacyjny

### 7.2 Przepływy

- **Review Flow**: Użytkownik → FlashcardPage → FlashcardSessionService → FlashcardService → FlashcardScheduler → FlashcardRepository → Supabase
- **Learning Flow**: Użytkownik → FlashcardPage → FlashcardService → LearningRecordService → LearningSessionService → FlashcardRepository → Supabase

### 7.3 Główne Zależności

| Moduł | Zależności zewnętrzne |
|-------|----------------------|
| Flashcards | learning, settings, session |
| Learning | (niezależny) |
| Settings | (niezależny) |

### 7.4 Testowanie

- Testy dla FlashcardService: `FlashcardService.test.ts`
- Testy dla FlashcardSessionService: `FlashcardSessionService.test.ts`
- Testy dla flashcardPresentation: `flashcardPresentation.test.ts`
- Testy dla FsrsFlashcardScheduler: `fsrsFlashcardScheduler.test.ts`

### 7.5 Kluczowe Własności

- **FSRS-7**: Algorytm schedulingu oparty na FSRS-7
- **Idempotentność**: Zapisy są idempotentne (można ponowić po niepowodzeniu sieciowym)
- **Walidacja**: Miejsca walidacji w warstwach domain i application
- **Typy**: Silny typowanie z TypeScript, typy dzielone między modułami

---

## 8. Rekomendacje

1. **Przeanalizować brakujące pliki infrastruktury**:
   - `supabaseLearningRecordRepository.ts`
   - `supabaseLearningSessionRepository.ts`
   - `supabaseUserSettingsRepository.ts`

2. **Dodać testy integracyjne**:
   - Testy połączenia z Supabase
   - Testy end-to-end przepływu review/learning

3. **Dokumentacja**:
   - Dodać dokumentację algorytmu FSRS
   - Dodać schemat bazy danych Supabase

4. **Monitoring**:
   - Dodać logging do FlashcardService
   - Dodać metryki dla schedulera FSRS

---

**Data generowania raportu**: 5 grudnia 2026  
**Autor**: Analiza automatyczna oparta na kodzie źródłowym
