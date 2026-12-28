# "Good today?" on the creek card

`docs/lexington_va/good_today.js` asks the live gauge on a stretch for its flow and water temperature and says whether they suit
trout, with the reading, its time and the reason. It is not a trout score and never calls a creek safe. No gauge on the stretch,
an old reading, or no usual flow for the date: "Unknown". The limits and their sources are at the top of that file.

    node good-today-build/hook.js docs/lexington_va      # once: the card, and "Good today" in Sort
    node good-today-build/build.js                       # after a new map build: which gauge stands on which stretch
    node good-today-build/test.js                        # the answers around each limit
