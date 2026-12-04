// Example documents for learning the screens. They are marked isSample: true.
// They load only when this browser has no saved documents yet.

function sampleDocument(fields) {
  return {
    documentType: 'Work Instruction',
    title: '',
    documentNumber: '',
    partNumber: '',
    revision: 'A',
    department: '',
    preparedBy: '',
    reviewer: '',
    effectiveDate: '',
    purpose: '',
    scope: '',
    safety: '',
    toolsMaterials: '',
    references: '',
    status: 'Draft',
    isSample: true,
    revisesId: '',
    basedOnRevision: '',
    updatedAt: '2026-10-01T12:00:00.000Z',
    steps: [],
    improvements: [],
    ...fields,
  }
}

function sampleStep(id, instruction, toolsOrParts, qualityCheck, safetyNote = '', imageNote = '', extra = {}) {
  return { id, instruction, toolsOrParts, qualityCheck, safetyNote, imageNote, ...extra }
}

export function sampleDocuments() {
  return [
    sampleDocument({
      id: 'sample-wi-asm-1042',
      documentType: 'Work Instruction',
      title: 'Assemble Coolant Pump Housing',
      documentNumber: 'WI-ASM-1042',
      partNumber: '1042-88 / Pump Housing Family',
      revision: 'C',
      department: 'Assembly',
      preparedBy: 'A. Chen',
      reviewer: 'M. Ortiz',
      effectiveDate: '2026-03-02',
      purpose:
        'Define the accepted method to assemble the coolant pump housing so each unit meets the torque and seal requirements.',
      scope:
        'Applies to part 1042-88 built on Assembly Cell 2. Does not cover motor winding, painting, or field repair.',
      safety:
        'Safety glasses and nitrile gloves. Isolate the seal press before loading a housing. Do not place hands between the platen and the part.',
      toolsMaterials:
        '10 mm hex driver, calibrated torque wrench 5–25 N·m, seal press fixture SP-14, lint-free wipes, O-ring kit 1042-OR.',
      references: 'Drawing 1042-88 Rev D, Torque Specification TS-17, Seal Press Setup WI-ASM-0991.',
      status: 'Released',
      updatedAt: '2026-10-02T14:30:00.000Z',
      improvements: [
        {
          id: 'sample-wi-asm-1042-imp1',
          date: '2026-04-18',
          proposal: 'Add a star-pattern stencil on the fixture so the torque sequence is visible without opening the drawing.',
          status: 'adopted',
          owner: 'A. Chen',
        },
      ],
      steps: [
        sampleStep(
          'sample-wi-asm-1042-s1',
          'Confirm the housing lot tag matches the traveler and that seal kit 1042-OR is the current revision.',
          'Traveler, kit 1042-OR',
          'Write the lot number and kit revision on the traveler before assembly starts.',
          '',
          'Photo of the housing lot tag next to the kit label.',
          {
            title: 'Match lot and kit',
            keyPoints: [
              {
                id: 'sample-wi-asm-1042-s1-k1',
                text: 'Read the lot tag and the kit revision out loud against the traveler.',
                kind: 'quality',
              },
            ],
            verifications: [
              {
                id: 'sample-wi-asm-1042-s1-v1',
                what: 'Lot number and kit revision match the traveler',
                method: 'visual',
                frequency: 'each',
                gageId: '',
                recordOn: 'traveler',
                passCriteria: 'Both identifiers written on the traveler before assembly starts.',
              },
            ],
          },
        ),
        sampleStep(
          'sample-wi-asm-1042-s2',
          'Wipe the seal bore with a lint-free wipe. Press the seal with fixture SP-14 until the seal face is flush.',
          'Lint-free wipes, seal press fixture SP-14',
          'Seal face is flush within 0.2 mm and shows no cuts or folds.',
          'Keep hands clear of the press platen. Do not cycle the press until the fixture is seated.',
          'Cross-section showing a correctly seated seal.',
          {
            title: 'Seat the seal',
            keyPoints: [
              {
                id: 'sample-wi-asm-1042-s2-k1',
                text: 'Fixture must be seated before you cycle the press.',
                kind: 'safety',
              },
              {
                id: 'sample-wi-asm-1042-s2-k2',
                text: 'Stop if the seal face is not flush or shows a cut or fold.',
                kind: 'quality',
              },
            ],
            ctqs: [
              {
                id: 'sample-wi-asm-1042-s2-c1',
                name: 'Seal face flushness',
                spec: 'Flush within 0.2 mm, no cuts or folds',
                method: 'visual',
                gageId: '',
                recordOn: 'none',
                balloon: '',
              },
            ],
            verifications: [
              {
                id: 'sample-wi-asm-1042-s2-v1',
                what: 'Seal face is flush and undamaged',
                method: 'visual',
                frequency: 'each',
                gageId: '',
                recordOn: 'none',
                passCriteria: 'Face sits flush. No cuts, folds, or nicks.',
              },
            ],
            mistakes: [
              {
                id: 'sample-wi-asm-1042-s2-m1',
                title: 'Twisted or proud seal',
                wrongNote: 'Seal sitting proud of the bore, or a fold in the lip.',
                rightNote: 'Seal face flush with the housing, lip smooth all around.',
                wrongImage: null,
                rightImage: null,
              },
            ],
            lessons: [
              {
                id: 'sample-wi-asm-1042-s2-l1',
                date: '2026-03-14',
                source: 'quality',
                whatHappened: 'A folded seal passed because the check was written as “press until seated” with no flush spec.',
                changeMade: 'The flush spec and a wrong-versus-right pair were added to this step.',
              },
            ],
          },
        ),
        sampleStep(
          'sample-wi-asm-1042-s3',
          'Fit the cover O-ring without a twist. Torque the six M6 cover screws to 12 N·m in the star pattern on drawing 1042-88.',
          '10 mm hex driver, calibrated torque wrench 5–25 N·m',
          'Each screw reads 12 N·m ± 1. Record the wrench ID on the traveler.',
          '',
          'Star-pattern torque sequence from drawing 1042-88.',
          {
            title: 'Torque the cover',
            keyPoints: [
              {
                id: 'sample-wi-asm-1042-s3-k1',
                text: 'O-ring must sit without a twist before any screw is started.',
                kind: 'knack',
              },
              {
                id: 'sample-wi-asm-1042-s3-k2',
                text: 'Use the star pattern. Do not go around the cover in a circle.',
                kind: 'quality',
              },
            ],
            ctqs: [
              {
                id: 'sample-wi-asm-1042-s3-c1',
                name: 'Cover screw torque',
                spec: '12 N·m ± 1',
                method: 'torque',
                gageId: '',
                recordOn: 'traveler',
                balloon: '',
              },
            ],
            verifications: [
              {
                id: 'sample-wi-asm-1042-s3-v1',
                what: 'Each of six M6 screws reads 12 N·m ± 1',
                method: 'torque',
                frequency: 'each',
                gageId: '',
                recordOn: 'traveler',
                passCriteria: 'All six in spec. Wrench ID written on the traveler.',
              },
            ],
          },
        ),
      ],
    }),
    sampleDocument({
      id: 'sample-sop-qa-2201',
      documentType: 'SOP',
      title: 'First-Article Inspection for Machined Housings',
      documentNumber: 'SOP-QA-2201',
      partNumber: 'BRG-200 housing family',
      revision: 'B',
      department: 'Quality',
      preparedBy: 'R. Patel',
      reviewer: 'L. Nguyen',
      effectiveDate: '2026-10-20',
      purpose:
        'Describe how Quality inspects the first machined housing in a lot before production is allowed to continue.',
      scope:
        'Applies to BRG-200 family housings from the CNC cell. Does not replace the in-process checks on later pieces.',
      safety:
        'Safety glasses. Deburr edges before handling. Do not lift a housing by the bearing bore.',
      toolsMaterials:
        'Calibrated micrometer 0–25 mm, bore gage, surface plate, drawing balloon list FA-2201, first-article form QF-14.',
      references: 'Drawing BRG-200-11 Rev F, Sampling procedure SOP-QA-1104, Calibration log CAL-08.',
      status: 'In Review',
      updatedAt: '2026-10-10T16:10:00.000Z',
      steps: [
        sampleStep(
          'sample-sop-qa-2201-s1',
          'Confirm the setup sheet, program number, and material cert match the work order before measuring the part.',
          'Work order, setup sheet, material cert',
          'All three identifiers match. Stop and notify the supervisor if any identifier differs.',
          '',
          'Photo of the work order header and setup sheet.',
          {
            title: 'Match identifiers',
            keyPoints: [
              {
                id: 'sample-sop-qa-2201-s1-k1',
                text: 'Stop the lot if any identifier differs. Do not measure a mismatched part.',
                kind: 'quality',
              },
            ],
            verifications: [
              {
                id: 'sample-sop-qa-2201-s1-v1',
                what: 'Work order, setup sheet, and material cert match',
                method: 'visual',
                frequency: 'first-last',
                gageId: '',
                recordOn: 'form',
                passCriteria: 'All three identifiers match before measuring.',
              },
            ],
          },
        ),
        sampleStep(
          'sample-sop-qa-2201-s2',
          'Measure the ballooned characteristics on form QF-14. Record the actual value, gage ID, and pass or fail for each row.',
          'Micrometer, bore gage, form QF-14',
          'Every balloon on drawing BRG-200-11 has a recorded result. Blank rows are not allowed.',
          'Deburr the handling edges before placing the housing on the surface plate.',
          'Example of a completed QF-14 row.',
          {
            title: 'Record ballooned characteristics',
            keyPoints: [
              {
                id: 'sample-sop-qa-2201-s2-k1',
                text: 'Deburr handling edges before the housing goes on the surface plate.',
                kind: 'safety',
              },
              {
                id: 'sample-sop-qa-2201-s2-k2',
                text: 'Blank rows on QF-14 are not allowed.',
                kind: 'quality',
              },
            ],
            ctqs: [
              {
                id: 'sample-sop-qa-2201-s2-c1',
                name: 'Ballooned characteristics on QF-14',
                spec: 'Every balloon on drawing BRG-200-11 has an actual, gage ID, and pass/fail',
                method: 'first-article',
                gageId: '',
                recordOn: 'form',
                balloon: 'QF-14',
              },
            ],
            verifications: [
              {
                id: 'sample-sop-qa-2201-s2-v1',
                what: 'Each ballooned row on form QF-14 is complete',
                method: 'gage',
                frequency: 'first-last',
                gageId: '',
                recordOn: 'form',
                passCriteria: 'Actual value, gage ID, and pass or fail on every row.',
              },
            ],
          },
        ),
        sampleStep(
          'sample-sop-qa-2201-s3',
          'Tag the part as first-article hold. Release the lot only after the reviewer signs form QF-14.',
          'Hold tag, form QF-14',
          'The signed form is filed with the lot traveler before the next piece is run.',
          '',
          'Hold-tag location on the housing flange.',
          {
            title: 'Hold until signed',
            verifications: [
              {
                id: 'sample-sop-qa-2201-s3-v1',
                what: 'Signed QF-14 filed with the traveler',
                method: 'visual',
                frequency: 'first-last',
                gageId: '',
                recordOn: 'form',
                passCriteria: 'Reviewer signature present before the next piece is run.',
              },
            ],
          },
        ),
      ],
    }),
    sampleDocument({
      id: 'sample-wi-mch-3310',
      documentType: 'Work Instruction',
      title: 'CNC Setup for Bearing Bore',
      documentNumber: 'WI-MCH-3310',
      partNumber: 'BRG-200',
      revision: 'A',
      department: 'Machining',
      preparedBy: 'J. Okonkwo',
      reviewer: '',
      effectiveDate: '',
      purpose:
        'Set up the horizontal mill so the bearing bore is bored to the diameter and true position on drawing BRG-200-11.',
      scope:
        'Applies to the first setup of the day on Mill 4 for the BRG-200 family. The operator still follows the in-process check sheet after setup.',
      safety:
        'Safety glasses and steel-toe shoes. Verify the spindle is at zero and the tool changer is clear before loading the boring bar.',
      toolsMaterials:
        'Boring bar B-42, 0–25 mm bore gage, soft jaws SJ-200, program O3310, setup sheet SS-3310.',
      references: 'Drawing BRG-200-11 Rev F, Program O3310, Machine warmup SOP-MCH-1002.',
      status: 'Draft',
      updatedAt: '2026-10-12T13:45:00.000Z',
      steps: [
        sampleStep(
          'sample-wi-mch-3310-s1',
          'Load soft jaws SJ-200 and indicate the bore center within 0.02 mm before setting the work offset.',
          'Soft jaws SJ-200, dial indicator',
          'Indicator sweep of the bore is within 0.02 mm. Record the offset on the setup sheet.',
          'Keep hands out of the work envelope while the axis is jogging.',
          'Indicator setup on the bore.',
          {
            title: 'Indicate the bore',
            keyPoints: [
              {
                id: 'sample-wi-mch-3310-s1-k1',
                text: 'Hands stay out of the envelope while the axis is jogging.',
                kind: 'safety',
              },
            ],
            ctqs: [
              {
                id: 'sample-wi-mch-3310-s1-c1',
                name: 'Bore center indication',
                spec: 'Within 0.02 mm',
                method: 'measure',
                gageId: '',
                recordOn: 'form',
                balloon: '',
              },
            ],
            verifications: [
              {
                id: 'sample-wi-mch-3310-s1-v1',
                what: 'Indicator sweep of the bore is within 0.02 mm',
                method: 'measure',
                frequency: 'first-last',
                gageId: '',
                recordOn: 'form',
                passCriteria: 'Offset recorded on the setup sheet.',
              },
            ],
          },
        ),
        sampleStep(
          'sample-wi-mch-3310-s2',
          'Install boring bar B-42, run program O3310 on the prove-out part, and measure the bore before running the lot.',
          'Boring bar B-42, bore gage, program O3310',
          'Bore diameter is 42.00 mm +0.02 / 0. Record the gage ID.',
          'Do not reach in to clear chips while the spindle is turning.',
          'Bore gage in the finished bore.',
          {
            title: 'Prove out the bore',
            keyPoints: [
              {
                id: 'sample-wi-mch-3310-s2-k1',
                text: 'Do not reach in to clear chips while the spindle is turning.',
                kind: 'safety',
              },
            ],
            ctqs: [
              {
                id: 'sample-wi-mch-3310-s2-c1',
                name: 'Bearing bore diameter',
                spec: '42.00 mm +0.02 / 0',
                method: 'gage',
                gageId: '',
                recordOn: 'form',
                balloon: '',
              },
            ],
            verifications: [
              {
                id: 'sample-wi-mch-3310-s2-v1',
                what: 'Prove-out bore diameter',
                method: 'gage',
                frequency: 'first-last',
                gageId: '',
                recordOn: 'form',
                passCriteria: '42.00 mm +0.02 / 0. Gage ID recorded.',
              },
            ],
          },
        ),
      ],
    }),
    sampleDocument({
      id: 'sample-sop-mfg-1008',
      documentType: 'SOP',
      title: 'Hand Deburr of Aluminum Covers',
      documentNumber: 'SOP-MFG-1008',
      partNumber: 'CVR-440 cover family',
      revision: 'A',
      department: 'Finishing',
      preparedBy: 'S. Alvarez',
      reviewer: 'M. Ortiz',
      effectiveDate: '2024-11-15',
      purpose:
        'Old method for hand deburr of aluminum covers. Superseded by the vibratory finish method in SOP-MFG-1140. Kept here so the old revision can still be read.',
      scope: 'Previously applied to CVR-440 covers before vibratory finishing was released. Do not use for new lots.',
      safety: 'Cut-resistant gloves and safety glasses. Point the blade away from the body and from other people.',
      toolsMaterials: 'Deburr blade DB-2, edge break gage, nylon brush.',
      references: 'Drawing CVR-440 Rev B. Superseded by SOP-MFG-1140.',
      status: 'Obsolete',
      updatedAt: '2026-06-01T11:00:00.000Z',
      steps: [
        sampleStep(
          'sample-sop-mfg-1008-s1',
          'Break the outer edges with blade DB-2 until the edge break is 0.2 to 0.4 mm.',
          'Deburr blade DB-2, edge break gage',
          'Edge break is within 0.2 to 0.4 mm on all outer edges.',
          'Cut-resistant gloves. Keep the blade path pointed away from the hand holding the cover.',
          'Acceptable edge break on the cover flange.',
          {
            title: 'Break outer edges',
            keyPoints: [
              {
                id: 'sample-sop-mfg-1008-s1-k1',
                text: 'Blade path points away from the hand holding the cover.',
                kind: 'safety',
              },
            ],
            ctqs: [
              {
                id: 'sample-sop-mfg-1008-s1-c1',
                name: 'Edge break',
                spec: '0.2 to 0.4 mm on all outer edges',
                method: 'gage',
                gageId: '',
                recordOn: 'none',
                balloon: '',
              },
            ],
          },
        ),
      ],
    }),
  ]
}
