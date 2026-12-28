import type { Question, SubjectContentBundle } from "@/types/curriculum";
import rawQuestions from "@/content/subjects/mgt-101-questions.json";

const mgtQuestions = rawQuestions as Question[];

export const MGT_101_RAW: Omit<SubjectContentBundle, "subject" | "pdfs"> = {
  lectures: [
    {
      id: "mgt-stakeholders",
      subjectId: "mgt-101",
      number: 1,
      title: "Stakeholders & Environment",
      summary:
        "Internal vs. external stakeholders, task environment forces, and general macro-environmental trends.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "mgt-1-1",
          number: "1.1",
          title: "Internal vs. External Stakeholders",
          guidingQuestion:
            "How do internal stakeholders differ from the task and general external environments?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "Stakeholders are all individuals or groups whose interests are affected by an organization's activities. Internal stakeholders consist of employees, owners, and the board of directors who operate directly inside the firm. External stakeholders split into the Task Environment (customers, competitors, suppliers, distributors, strategic allies, unions, regulators, and special-interest groups) and the General Environment (economic, technological, sociocultural, demographic, political-legal, and international forces).",
          examNote:
            "Board of directors, owners, and employees are ALWAYS Internal Stakeholders—never classify them under the Task Environment.",
          rememberBox:
            "Task Environment forces interact directly with daily operations; General Environment forces affect the entire industry indirectly and cannot be easily controlled by a single firm.",
          quickSummary: [
            "Internal (3): Employees, Owners, Board of Directors.",
            "Task Environment: Customers, Competitors, Suppliers, Distributors, Strategic Allies, Regulators.",
            "General Environment (6): Economic, Technological, Sociocultural, Demographic, Political-Legal, International.",
          ],
        },
      ],
    },
    {
      id: "mgt-decision",
      subjectId: "mgt-101",
      number: 2,
      title: "Decision-Making",
      summary:
        "Rational vs. nonrational models, bounded rationality, satisficing, heuristics, and cognitive biases.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "mgt-2-1",
          number: "2.1",
          title: "Rational Model vs. Bounded Rationality & Biases",
          guidingQuestion:
            "Why do real managers rely on satisficing and intuition instead of the classical rational model?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "The classical Rational Decision-Making Model assumes complete information, logical evaluation of every alternative, and an optimal choice across four stages: identify the problem, think up alternatives, evaluate and select a solution, and implement and evaluate. In reality, Herbert Simon's Bounded Rationality explains that time, cost, and cognitive limits force managers into Satisficing—selecting the first alternative that is 'good enough' rather than exhaustively optimal.",
          examNote:
            "Frequent exam distinctions: Availability bias (relying on recent/vivid memories), Confirmation bias (seeking only supporting evidence), Anchoring bias (over-relying on the initial figure), and Escalation of Commitment (pouring more resources into a failing choice).",
          rememberBox:
            "Rational model = prescriptive (how managers SHOULD decide); Nonrational models = descriptive (how managers ACTUALLY decide).",
          quickSummary: [
            "Bounded rationality leads managers to satisfice rather than optimize.",
            "Groupthink occurs when desire for harmony suppresses critical evaluation.",
            "Devil's advocacy assigns a critic to challenge group assumptions.",
          ],
        },
      ],
    },
    {
      id: "mgt-control",
      subjectId: "mgt-101",
      number: 3,
      title: "Control Process",
      summary:
        "The four-step control cycle, Balanced Scorecard perspectives, and bureaucratic vs. decentralized control.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "mgt-3-1",
          number: "3.1",
          title: "Four Steps of Control & Balanced Scorecard",
          guidingQuestion:
            "How does the control process close the management loop, and what four perspectives form the Balanced Scorecard?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "Control monitors performance, compares it with goals, and takes corrective action as needed across four sequential steps: (1) Establish standards, (2) Measure performance, (3) Compare performance to standards, and (4) Take corrective action if necessary. Kaplan and Norton's Balanced Scorecard gives top managers a comprehensive view across four perspectives: Financial, Customer, Internal Business Processes, and Innovation & Learning.",
          examNote:
            "Watch timing of controls: Feedforward control prevents problems BEFORE work begins, Concurrent control monitors DURING execution, and Feedback control evaluates AFTER output is produced.",
          rememberBox:
            "Strategy Maps visually link the four Balanced Scorecard perspectives from Learning & Growth up to Financial results.",
          quickSummary: [
            "4 Control Steps: Standards -> Measure -> Compare -> Correct.",
            "4 Balanced Scorecard Perspectives: Financial, Customer, Internal Business, Innovation & Learning.",
            "PDCA Cycle: Plan -> Do -> Check -> Act.",
          ],
        },
      ],
    },
    {
      id: "mgt-negotiation",
      subjectId: "mgt-101",
      number: 4,
      title: "Negotiation, Power & Emotions",
      summary:
        "Distributive vs. integrative negotiation, French & Raven's five bases of power, and emotional intelligence.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "mgt-4-1",
          number: "4.1",
          title: "Negotiation Strategies, Bases of Power & Emotional Intelligence",
          guidingQuestion:
            "What separates distributive from integrative negotiation, and personal power from positional power?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "Distributive negotiation treats resources as a fixed pie (win-lose), whereas Integrative negotiation seeks a win-win outcome that expands mutual value. French and Raven identify five bases of power: three Positional powers (Legitimate, Reward, Coercive) tied to formal rank, and two Personal powers (Expert and Referent) earned through knowledge and respect. Emotional Intelligence (EI) spans Self-Awareness, Self-Management, Social Awareness (Empathy), and Relationship Management.",
          examNote:
            "Personal power (Expert + Referent) consistently correlates more strongly with employee commitment than Coercive power, which produces only resistance or reluctant compliance.",
          rememberBox:
            "Distributive = Fixed pie (Win-Lose). Integrative = Expanding pie (Win-Win).",
          quickSummary: [
            "Positional Power (3): Legitimate, Reward, Coercive.",
            "Personal Power (2): Expert, Referent.",
            "4 EI Dimensions: Self-Awareness, Self-Management, Social Awareness, Relationship Management.",
          ],
        },
      ],
    },
  ],
  examNightSheet: {
    keyNumbers: [
      {
        label: "Internal Stakeholder Groups",
        value: "3",
        isNumeric: true,
        note: "Employees, Owners, Board of Directors",
      },
      {
        label: "General Macro Environment Forces",
        value: "6",
        isNumeric: true,
        note: "Economic, Tech, Sociocultural, Demographic, Political-Legal, International",
      },
      {
        label: "Balanced Scorecard Perspectives",
        value: "4",
        isNumeric: true,
        note: "Financial, Customer, Internal Business, Innovation & Learning",
      },
      {
        label: "French & Raven Bases of Power",
        value: "5",
        isNumeric: true,
        note: "3 Positional (Legitimate, Reward, Coercive) + 2 Personal (Expert, Referent)",
      },
    ],
    distinctions: [
      {
        leftLabel: "Task Environment",
        rightLabel: "General Environment",
        leftDetail: "Direct daily impact: customers, competitors, suppliers, distributors, regulators.",
        rightDetail: "Broad uncontrollable macro forces: economic, demographic, technological, legal.",
        examTrap:
          "Employees and Board of Directors belong to NEITHER—they are Internal Stakeholders.",
      },
      {
        leftLabel: "Rational Model",
        rightLabel: "Bounded Rationality (Satisficing)",
        leftDetail: "Assumes complete information and picks the single optimal solution.",
        rightDetail: "Acknowledges human limits and picks the first satisfactory ('good enough') option.",
        examTrap:
          "Escalation of commitment means increasing investment in a failing decision to justify past choices.",
      },
      {
        leftLabel: "Distributive Negotiation",
        rightLabel: "Integrative Negotiation",
        leftDetail: "Fixed-pie, win-lose bargaining over a single limited resource.",
        rightDetail: "Collaborative win-win problem solving aimed at long-term relationships.",
        examTrap:
          "Personal power (Expert & Referent) drives commitment; Coercive power causes resistance.",
      },
    ],
    keyFormulasOrProofs: [
      {
        title: "Four-Step Control Process",
        expression: "1. Establish Standards -> 2. Measure Performance -> 3. Compare -> 4. Take Corrective Action",
        isCode: true,
        note: "Management by Exception focuses attention only on significant deviations from standards.",
      },
      {
        title: "Control Timing Taxonomy",
        expression: "Feedforward (Before) | Concurrent (During) | Feedback (After)",
        isCode: true,
        note: "Feedforward prevents defects upfront; Feedback corrects outputs after completion.",
      },
      {
        title: "Power Taxonomy (French & Raven)",
        expression: "Positional = Legitimate + Reward + Coercive  |  Personal = Expert + Referent",
        isCode: false,
        note: "Referent power stems from personal attraction, trust, and admiration.",
      },
      {
        title: "Four Components of Emotional Intelligence",
        expression: "Self-Awareness · Self-Management · Social Awareness · Relationship Management",
        isCode: false,
        note: "Empathy sits under Social Awareness.",
      },
    ],
  },
  questions: mgtQuestions,
};
