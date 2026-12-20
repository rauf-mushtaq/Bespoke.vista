/* Sample results for the Career Coach preview mode, used only while no Career Coach API is
   configured. "Sam Taylor" is a fictional person; none of this is real data. */
window.BV_CC_DEMO = {
  profile: {
    name: 'Sam Taylor (sample)',
    headline: 'Operations Manager, warehousing and distribution',
    location: 'Leeds, West Yorkshire',
    email: 'sam.taylor@example.com',
    phone: '',
    links: [],
    summary: 'Operations manager with 12 years in warehousing and distribution, running multi-shift sites of up to 140 people. Known for turning around underperforming sites, introducing a warehouse management system and cutting waste.',
    years_experience: '12 years',
    sectors: ['Logistics', 'Retail distribution'],
    experience: [
      { title: 'Operations Manager', organisation: 'Northern Freight Distribution (sample)', location: 'Leeds', start: '2019', end: 'Present',
        highlights: ['Run a 140-person, three-shift distribution centre for a national retailer', 'Led the roll-out of a new warehouse management system across two sites', 'Cut packaging waste by 30% through a supplier and process review'] },
      { title: 'Shift Manager', organisation: 'Pennine Retail Logistics (sample)', location: 'Wakefield', start: '2015', end: '2019',
        highlights: ['Managed a night shift of 45 people', 'Improved pick accuracy from 97.1% to 99.4%'] },
      { title: 'Team Leader', organisation: 'Pennine Retail Logistics (sample)', location: 'Wakefield', start: '2012', end: '2015',
        highlights: ['Trained 30+ new starters a year during peak season'] }
    ],
    education: [{ qualification: 'BA (Hons) Business Management', institution: 'Leeds Beckett University', year: '2011' }],
    skills: ['Operations management', 'People leadership', 'Warehouse management systems', 'Lean and continuous improvement', 'Health and safety', 'Budget management', 'Supplier management', 'Change management', 'KPI reporting'],
    certifications: ['NEBOSH General Certificate', 'Lean Six Sigma Green Belt'],
    languages: [],
    achievements: ['Cut packaging waste by 30%', 'Pick accuracy up to 99.4%'],
    coach_observations: [
      'Every role has involved fixing something that was broken. You seem to be at your best in a turnaround.',
      'Your proudest results are about waste and process, not volume. That points beyond pure operations.',
      'You have stayed in one sector and region for 12 years. Your skills travel further than your CV suggests.',
      'Your highlights stop at numbers. There is no mention of what you enjoyed or what you would change.'
    ],
    missing_information: ['Budget size you manage', 'Results from the warehouse management system roll-out (time, cost, accuracy)', 'Any sustainability or ESG reporting you have done'],
    source_notes: ['Preview mode: this is a sample profile for a fictional person, not built from anything you shared.']
  },

  challenge: {
    reflection: 'You describe yourself as someone who fixes things, and your track record backs that up. You also say time with family is one of your top values, yet you are aiming for a regional operations role that would mean more sites, more travel and more evenings on call. And the part of your work you light up about, the waste reduction project, is the part you mention least when you describe your future. Something here doesn\'t add up yet.',
    questions: [
      { id: 'q1', theme: 'Family versus promotion', question: 'If the regional role meant two nights a week away and being on call at weekends, what would you say to your children about why you took it?', why: 'You chose "Time with family" as a top value, but your five-year plan is a bigger version of a job you say drains you.', answer: '' },
      { id: 'q2', theme: 'Following the energy', question: 'The packaging waste project is the thing you are proudest of. What would it take for that kind of work to be most of your job rather than a side project?', why: 'You lost track of time on it, and you said you want work with purpose.', answer: '' },
      { id: 'q3', theme: 'Money and risk', question: 'You need at least £50,000 a year. How long could you live on less while you built something new, and who else would that decision affect?', why: 'You are open to starting a business, but your income floor and commitments make a big leap risky without a plan.', answer: '' },
      { id: 'q4', theme: 'What stopped you', question: 'You said you have "never had time" to make a change. What did you choose to spend that time on instead, and would you choose it again?', why: '"No time" is usually a decision about priorities. Naming it makes the next decision easier.', answer: '' }
    ]
  },

  report: {
    snapshot: 'Sam is an experienced operations leader who is at their best fixing broken processes and cutting waste. Their values point to purpose, family time and security; their current plan points to a bigger, busier version of the same job.',
    alignment: {
      score: 58,
      summary: 'Your skills and your career goals line up well. Your lifestyle and family goals pull against the path you are currently on, and your sense of purpose is not yet part of the plan.',
      areas: [
        { area: 'Career direction', status: 'tension', comment: 'Your plan is promotion in operations, but your energy comes from improvement and sustainability work.' },
        { area: 'Lifestyle', status: 'conflict', comment: 'You want predictable hours and no weekend call-outs; regional operations roles usually demand both.' },
        { area: 'Money', status: 'aligned', comment: 'Your experience supports £50,000+ in several directions, including the ones that suit your life better.' },
        { area: 'Relationships and family', status: 'tension', comment: 'Time with family is a top value but has no protected place in your five-year plan.' },
        { area: 'Health and wellbeing', status: 'unclear', comment: 'Not shared. Worth thinking about given the shift patterns you described.' },
        { area: 'Learning and growth', status: 'aligned', comment: 'You learn fast and already hold Lean and NEBOSH qualifications.' },
        { area: 'Values', status: 'tension', comment: 'Purpose and impact matter to you, but nothing in your plan delivers them.' }
      ],
      tensions: [
        { between: 'Promotion and family time', explanation: 'The obvious next step adds travel, sites and on-call duties at exactly the time you want more evenings and weekends at home.', question: 'What would a step up look like if it had to fit around school pick-ups twice a week?' },
        { between: 'Security and starting something', explanation: 'You are drawn to building your own business but need a high, steady income.', question: 'Could you test a business idea in 5 hours a week for six months before deciding?' },
        { between: 'What you\'re proud of and what you plan', explanation: 'Your waste reduction work is your best story, but it is missing from your future.', question: 'What if that story was the centre of your next CV?' }
      ]
    },
    strengths: ['Proven turnaround leader with measurable results', 'Rare mix of frontline leadership and systems implementation', 'Lean Six Sigma and NEBOSH qualified', 'Credible with both shop floor teams and senior managers'],
    blind_spots: ['Underselling your sustainability results', 'Assuming your skills only fit logistics', 'Treating "no time" as a fact rather than a choice'],
    paths: [
      { id: 'p1', title: 'Sustainability and Packaging Operations Lead', type: 'career_pivot', summary: 'Lead waste, packaging and carbon reduction programmes in a retailer, manufacturer or 3PL.', why_fit: 'Builds directly on your proudest result and your Lean background, with operations credibility most sustainability candidates lack.', alignment_note: 'Mostly office or hybrid with fewer out-of-hours calls; strongly matches your purpose value.', fit_score: 86, roles: ['Sustainability Manager', 'Packaging Sustainability Lead', 'ESG Operations Manager', 'Continuous Improvement and Sustainability Manager'], search_keywords: 'sustainability manager operations', salary_range: 'Indicative £48,000 to £65,000', demand: 'Growing: driven by Extended Producer Responsibility rules for packaging and net zero reporting.', time_to_transition: '6 to 12 months', gaps_to_close: ['Carbon accounting basics (for example IEMA Foundation)', 'A written case study of your 30% waste reduction'], first_steps: ['Quantify your packaging project in money, tonnes and carbon', 'Speak to three sustainability managers on LinkedIn about their role', 'Take the IEMA Foundation Certificate in Environmental Management'], risks: 'Some roles are reporting-heavy; look for ones with real operational change.' },
      { id: 'p2', title: 'Continuous Improvement Manager', type: 'step_up', summary: 'Lead Lean and process improvement across several sites without running day-to-day operations.', why_fit: 'Uses your Lean Six Sigma training and turnaround record.', alignment_note: 'More predictable hours than site management; some travel.', fit_score: 80, roles: ['Continuous Improvement Manager', 'Operational Excellence Manager', 'Lean Manager'], search_keywords: 'continuous improvement manager', salary_range: 'Indicative £50,000 to £62,000', demand: 'Steady demand across logistics, manufacturing and food.', time_to_transition: '3 to 6 months', gaps_to_close: ['Black Belt or equivalent project portfolio'], first_steps: ['Write up three improvement projects with before-and-after figures', 'Apply for two roles to test the market'], risks: 'Can become a reporting role if leadership doesn\'t back change.' },
      { id: 'p3', title: 'Regional Operations Manager', type: 'same_track', summary: 'The traditional next step: responsibility for several distribution sites.', why_fit: 'Your experience matches the job adverts closely.', alignment_note: 'Conflicts with your family time and predictable-hours goals.', fit_score: 62, roles: ['Regional Operations Manager', 'General Manager, Distribution'], search_keywords: 'regional operations manager logistics', salary_range: 'Indicative £60,000 to £80,000 plus car', demand: 'Strong and steady.', time_to_transition: '0 to 6 months', gaps_to_close: ['Multi-site P&L ownership'], first_steps: ['Only pursue this after answering the family question honestly'], risks: 'More of what drains you, for more money.' },
      { id: 'p4', title: 'Freelance Warehouse Improvement Consultant', type: 'freelance', summary: 'Short projects helping small and mid-sized warehouses cut waste and improve accuracy.', why_fit: 'Turnarounds are your strongest story, and smaller firms can\'t afford a full-time improvement manager.', alignment_note: 'High control over hours once established; income less predictable at first.', fit_score: 68, roles: ['Interim Operations Manager', 'Lean Consultant', 'Warehouse Consultant'], search_keywords: 'interim operations manager warehouse', salary_range: 'Indicative day rate £350 to £550', demand: 'Healthy interim market; consulting needs a network.', time_to_transition: '12 to 24 months', gaps_to_close: ['A small network of business owners', 'Simple offer and pricing'], first_steps: ['Do one paid weekend audit for a contact', 'Join a local business network'], risks: 'Income gaps between projects; you need a buffer.' },
      { id: 'p5', title: 'Packaging Waste Compliance Service', type: 'emerging_niche', summary: 'Help small online retailers comply with new packaging reporting rules and cut packaging costs at the same time.', why_fit: 'New UK packaging rules create demand from businesses with no in-house expertise, and you have done this for real.', alignment_note: 'Could start as a side project and grow at your pace; strongly matches purpose and building something of your own.', fit_score: 72, roles: ['Packaging Compliance Consultant', 'EPR Compliance Specialist'], search_keywords: 'packaging EPR compliance', salary_range: 'Indicative first-year revenue £15,000 to £40,000 alongside a job', demand: 'Emerging: many smaller businesses are only now realising they are affected.', time_to_transition: '6 to 18 months', gaps_to_close: ['Detailed knowledge of the reporting rules', 'A simple website and offer'], first_steps: ['Read the government guidance on packaging EPR', 'Offer three free reviews to local e-commerce businesses to test demand'], risks: 'Rules may change; keep it a side project until it proves itself.' }
    ],
    trends: [
      { trend: 'Packaging Extended Producer Responsibility (EPR)', relevance: 'Creates new roles and consulting demand where your experience is directly relevant.' },
      { trend: 'Warehouse automation and AI', relevance: 'Employers need leaders who can bring people through change, not just run sites.' },
      { trend: 'Scope 3 carbon reporting', relevance: 'Retailers are pushing suppliers and logistics partners for carbon data.' }
    ],
    action_plan: {
      days_30: ['Have the honest family conversation about the regional role', 'Write up the packaging project with full numbers', 'Update your LinkedIn headline to lead with improvement and sustainability'],
      days_60: ['Book the IEMA Foundation course', 'Have three conversations with people in sustainability roles', 'Apply for two continuous improvement roles to test your value'],
      days_90: ['Decide between the sustainability pivot and continuous improvement', 'Run one free packaging review for a small business', 'Review this plan with a coach']
    },
    coach_challenge: 'You have spent 12 years being very good at a job you mostly describe in terms of what it costs you. The promotion you are planning would make you better paid and less present. Your best work, the work you are proud of, points somewhere else. The question isn\'t whether you can make a change; it\'s whether you will give yourself permission to.',
    session_questions: ['What would "enough" look like, in money and in time?', 'Who would you be letting down if you stepped off the promotion track, and is that real?', 'What is the smallest test of the packaging idea you could run this month?']
  },

  cv: {
    name: 'Sam Taylor',
    headline: 'Operations and Sustainability Leader | Packaging and Waste Reduction | Lean Six Sigma',
    contact: { email: 'sam.taylor@example.com', phone: '07700 900000', location: 'Leeds', links: [] },
    summary: 'Operations leader with 12 years in warehousing and distribution, specialising in waste reduction and process improvement. Led a packaging review that cut waste by 30% and a warehouse management system roll-out across two sites. Combines frontline leadership of 140-person teams with Lean Six Sigma and NEBOSH qualifications, and now focused on leading sustainability programmes with real operational impact.',
    key_skills: ['Packaging waste reduction', 'Lean Six Sigma (Green Belt)', 'Continuous improvement', 'Supplier engagement', 'Change management', 'Warehouse management systems', 'KPI and sustainability reporting', 'Health and safety (NEBOSH)', 'Budget management', 'Stakeholder management'],
    experience: [
      { title: 'Operations Manager', organisation: 'Northern Freight Distribution', location: 'Leeds', dates: '2019 to present', bullets: ['Cut packaging waste by 30% by leading a supplier and process review, saving [add £ saving] a year', 'Led the roll-out of a new warehouse management system across two sites, improving [add measure] within [add timeframe]', 'Lead a 140-person, three-shift distribution centre for a national retailer, managing a [add budget] budget', 'Introduced weekly improvement huddles that [add result]'] },
      { title: 'Shift Manager', organisation: 'Pennine Retail Logistics', location: 'Wakefield', dates: '2015 to 2019', bullets: ['Raised pick accuracy from 97.1% to 99.4% through process redesign and coaching', 'Managed a night shift of 45 people'] },
      { title: 'Team Leader', organisation: 'Pennine Retail Logistics', location: 'Wakefield', dates: '2012 to 2015', bullets: ['Trained more than 30 new starters a year for peak season'] }
    ],
    education: [{ qualification: 'BA (Hons) Business Management', institution: 'Leeds Beckett University', dates: '2011' }],
    certifications: ['Lean Six Sigma Green Belt', 'NEBOSH General Certificate'],
    additional: [],
    tailoring_notes: ['Moved the packaging waste result to the top: it is your strongest evidence for sustainability roles', 'Rewrote the headline to lead with sustainability and improvement rather than site management', 'Added sustainability-related skills that your experience supports'],
    to_verify: ['Annual £ saving from the packaging review', 'Measured results of the warehouse management system roll-out', 'Size of the budget you manage', 'Result of the weekly improvement huddles']
  }
};
