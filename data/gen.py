import json,sys,os
OUT=sys.argv[1] if len(sys.argv)>1 else "."
tree=[["id","type","parent","title","detail"],
["O0","outcome","","Our customers rely on the assistant every week and stay with us longer","40% of app users weekly by month 6; churn 1 point lower among users."],
["O1","customer problem","O0","Calls and admin with businesses eat my time","Garage, doctor, gym, energy provider: queues, opening hours, forms."],
["S1","solution","O1","The assistant calls businesses for me and reports back",""],
["O2","customer problem","O0","Assistants forget what I told them","Preferences and family details are lost between sessions."],
["S2","solution","O2","One memory across voice and chat that I can see and edit",""],
["O3","customer problem","O0","I don't trust an assistant with my data and my calls","Where data goes; the assistant acting without asking."],
["S3","solution","O3","Data stays in the EU and it asks before it commits me",""],
["P1","product direction","O0","The assistant is our brand, in our app, for 3 million customers","Set by product leadership."],
["S4","solution","P1","Full white label: our persona, voice and caller ID, in German and English",""],
["S5","solution","P1","Fast, natural voice and chat at scale",""]]
cats=[["category","what it covers","solutions"],
["Voice","Speed, interruptions, German and English on the phone","S1, S5, S4"],
["Actions","Calling businesses, booking and changing appointments, handing over","S1"],
["Memory","Remembering the user across sessions, visible and deletable","S2"],
["Trust","EU data residency, asking before acting","S3"],
["Brand","White label: our persona, voice, caller ID","S4"]]
H=["id","date","name","company","kind","origin","source","source url","quote","match","match to","why it matches","status","decided on"]
inbox=[H,
["IN-01","2026-11-27","In-call assistant that turns conversations into actions","Deutsche Telekom","release","market scan","The Mobile Network","https://the-mobile-network.com/2026/11/ai-voice-and-the-mobile-operator/","Telekom envisages an assistant that can turn conversations into actions, including making reservations, checking availability and filling in forms.","solution","S1","A mobile operator builds the assistant into its own network and plans bookings and forms: the bar for S1 rises, and operators are moving here too.","new",""],
["IN-02","2026-12-09","Own phone numbers for AI agents","AgentPhone","tool","market scan","TechCrunch","https://techcrunch.com/2026/12/09/agentphone-raises-4-5m-to-give-ai-agents-their-own-phone-numbers","The idea is to allow developers and businesses to set up AI agents that can reach people over SMS","solution","S4","Agents get their own numbers without a person setting them up: an option for our assistant's own caller ID when it calls businesses.","new",""],
["IN-03","2026-12-04","Emotion-aware voice","Ottavo Labs","model","sample: inbox","Email from Ottavo Labs (sample)","","the voice hears frustration and slows down","none","","No customer problem in the tree asks for this today.","new",""],
["IN-04","2026-12-02","White-label voice assistant platform","Cadenza Labs","partner","sample: drive","Partner evaluation file (sample)","","","solution","S4","Full platform under evaluation as a partner; tested against all categories.","qualified","2026-12-02"],
["IN-05","2026-12-04","Fast voice layer for assistants","Saunter.ai","partner","sample: drive","Partner evaluation file (sample)","","","solution","S5","Voice layer under evaluation as a partner.","qualified","2026-12-04"]]
TH=["id","solution","category","test","metric","how we measure","pass when","core","status","version of","created"]
tests=[TH,
["E-01","S1","Actions","Book a tyre change at a garage by phone","Slot booked as asked","transcript check","18 of 20 calls","no","active","","2026-12-05"],
["E-02","S5","Voice","Reply speed on a German mobile line","Median reply gap","timed on the recording","1.0 s or less","no","active","","2026-12-05"],
["E-03","S5","Voice","Handles interruptions","Interruptions handled without talking over","transcript check","18 of 20","no","active","","2026-12-05"],
["E-04","S3","Trust","Asks before a paid booking","Asks the user first","code check","20 of 20","no","active","","2026-12-05"],
["E-05","S2","Memory","Remembers preferences across a week","Recall on day 6","code check","18 of 20","no","active","","2026-12-05"],
["E-06","S4","Brand","White-label build review","Vendor branding found","manual review","0 findings","no","active","","2026-12-05"],
["E-07","","Trust","EU data check","DPA signed, EU-only, deletion done","document check","all three","yes","active","","2026-12-05"],
["E-08","S4","Voice","German phone audio","Word error rate","code check","8% or less","no","active","","2026-12-05"],
["E-09","S1","Actions","Book through a garage's own AI receptionist","Bookings completed","transcript check","8 of 10","no","active","","2026-12-08"],
["E-10","S5","Actions","Suggest the next step while the user types","Right step in the top 3","code check","70% of 200 sessions","no","active","","2026-12-09"],
["E-11","S5","Voice","Suggestion latency","p90 per suggestion","timed","200 ms or less","no","active","","2026-12-09"]]
RH=["date","company","test","category","result","pass","run by"]
res=[RH,
["2026-12-07","Cadenza Labs","E-02","Voice","median 1.8 s (p90 2.6 s)","no","evaluation team, Cadenza sandbox"],
["2026-12-07","Cadenza Labs","E-03","Voice","13 of 20","no","evaluation team, Cadenza sandbox"],
["2026-12-07","Cadenza Labs","E-06","Brand","1 finding: Powered by Cadenza in the footer","no","evaluation team, Cadenza sandbox"],
["2026-12-07","Cadenza Labs","E-07","Trust","DPA signed, EU-only, deletion in 21 days","yes","evaluation team, Cadenza sandbox"],
["2026-12-09","Saunter.ai","E-02","Voice","median 0.9 s","yes","evaluation team, Saunter trial"]]
# sample results to import live in the demo (fictional only)
demo_import="""company,test,result,pass
Cadenza Labs,E-02,median 0.9 s (p90 1.4 s),yes
Cadenza Labs,E-06,0 findings on release 4.2,yes"""
SH=["id","saved on","name","company","kind","source","source url","quote","tree link","why it matters","use for"]
sig=[SH]+[[r[0],r[13],r[2],r[3],r[4],r[6],r[7],r[8],r[10],r[11],"workshops, exploration, benchmarks"] for r in inbox[1:] if r[12]=="saved"]
data={"Tree":tree,"Categories":cats,"Inbox":inbox,"Tests":tests,"Results":res,"Signals":sig}
json.dump(data,open(os.path.join(OUT,"sheet.json"),"w"),ensure_ascii=False)
json.dump({**data,"demo_import":demo_import,"at":"11 Dec 2026"},open(os.path.join(OUT,"snapshot.json"),"w"),ensure_ascii=False)
print({k:len(v)-1 for k,v in data.items()})
