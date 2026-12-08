# Spec Delta

## MODIFIED Requirements

### Requirement: Parts show their subtitle

The catalog SHALL let a part record an optional English subtitle that explains its name, such as the meaning of a tire code. The parts view SHALL show the subtitle directly under the part's name, styled as secondary text and grouped with the name: the subtitle SHALL sit closer to the name than to the variant images below it. A part with no subtitle SHALL be shown without one. The tires SHALL carry these subtitles: RW32 "Right Wing", LW32 "Left Wing", H36 "Horn", C36 "Claw".

#### Scenario: Tire code explained

- **WHEN** a signed-in user opens the tires in the parts view
- **THEN** H36 is shown with the subtitle "Horn", C36 with "Claw", RW32 with "Right Wing" and LW32 with "Left Wing"

#### Scenario: Subtitle sits with the name

- **WHEN** a signed-in user views H36 in the parts view
- **THEN** the gap between the H36 name and its subtitle "Horn" is smaller than the gap between "Horn" and H36's variant images

#### Scenario: Part without a subtitle

- **WHEN** the user views a part whose catalog entry records no subtitle, such as the Storm Falcon cowl
- **THEN** no subtitle line is shown for it

#### Scenario: Empty subtitle rejected

- **WHEN** a part's catalog entry records a subtitle that is empty or only whitespace
- **THEN** catalog validation reports an error naming that part
